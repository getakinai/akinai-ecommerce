import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import Product from '#models/product'
import MarketService from '#services/market_service'
import { createAdminUser } from '#tests/helpers/admin'
import { catalogGet } from '#tests/helpers/storefront_catalog'

const UNSAFE_DESCRIPTION =
  '<p>Soft cotton</p><script>alert(1)</script><a href="javascript:alert(1)">Buy</a>'

test.group('Staff products: HTML sanitization', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('strips executable HTML from a saved product description', async ({ client, assert }) => {
    const user = await createAdminUser('admin')
    const marketService = await app.container.make(MarketService)
    await marketService.ensurePrimary({
      name: 'New Zealand',
      currencyCode: 'NZD',
      pricesIncludeTax: true,
      countryCodes: ['NZ'],
    })

    const created = await client
      .post('/admin/products')
      .json({
        title: 'Sanitized Tee',
        description: UNSAFE_DESCRIPTION,
        status: 'active',
        price: 25,
        options: [],
      })
      .accept('json')
      .withCsrfToken()
      .withGuard('web')
      .loginAs(user)

    created.assertStatus(201)
    const description = created.body().data.description as string
    assert.include(description, '<p>Soft cotton</p>')
    assert.notInclude(description, '<script')
    assert.notInclude(description, 'javascript:')

    const product = await Product.findOrFail(created.body().data.id)
    assert.equal(product.description, description)

    const storefront = await catalogGet(client, `/store/products/view/${product.slug}`)
    storefront.assertStatus(200)
    const storefrontDescription = storefront.body().data.description as string
    assert.include(storefrontDescription, '<p>Soft cotton</p>')
    assert.notInclude(storefrontDescription, '<script')
    assert.notInclude(storefrontDescription, 'javascript:')
  })
})
