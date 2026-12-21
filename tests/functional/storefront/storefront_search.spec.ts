import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import limiter from '@adonisjs/limiter/services/main'
import testUtils from '@adonisjs/core/services/test_utils'
import MarketService from '#services/market_service'
import ProductService from '#services/product_service'
import { catalogGet } from '#tests/helpers/storefront_catalog'

async function seedSearchCatalog() {
  const marketService = await app.container.make(MarketService)
  const productService = await app.container.make(ProductService)

  await marketService.ensurePrimary({
    name: 'New Zealand',
    currencyCode: 'NZD',
    pricesIncludeTax: true,
    countryCodes: ['NZ'],
  })

  const tee = await productService.create({
    title: 'Harbor Tee',
    description: 'Soft cotton tee',
    status: 'active',
    price: 25,
    options: [],
  })
  await productService.create({
    title: 'Harbor Draft',
    description: null,
    status: 'draft',
    price: 25,
    options: [],
  })
  await productService.create({
    title: 'Garden Mug',
    description: null,
    status: 'active',
    price: 12,
    options: [],
  })

  return { tee }
}

test.group('Storefront search', (group) => {
  group.each.setup(async () => {
    await limiter.clear(['memory'])
    return testUtils.db().withGlobalTransaction()
  })
  group.each.timeout(20_000)

  test('returns active products that match the query', async ({ client, assert }) => {
    const { tee } = await seedSearchCatalog()

    const response = await catalogGet(client, '/store/search?q=harbor')

    response.assertStatus(200)
    assert.deepEqual(
      response.body().data.map((row: { title: string }) => row.title),
      ['Harbor Tee']
    )
    assert.equal(response.body().data[0].id, tee.id)
    assert.equal(response.body().data[0].price, 25)
  })

  test('rejects a missing catalog token', async ({ client }) => {
    await seedSearchCatalog()

    const response = await client.get('/store/search?q=harbor').accept('json')

    response.assertStatus(401)
  })

  test('rejects an empty query', async ({ client }) => {
    await seedSearchCatalog()

    const response = await catalogGet(client, '/store/search?q=')

    response.assertStatus(422)
  })
})
