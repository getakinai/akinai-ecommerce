import { test } from '@japa/runner'
import app from '@adonisjs/core/services/app'
import testUtils from '@adonisjs/core/services/test_utils'
import { SimplePaginator } from '@adonisjs/lucid/database'
import Product from '#models/product'
import { MemorySearchEngine } from '#search/memory_search_engine'
import ProductService from '#services/product_service'

async function resetMemoryIndex() {
  const engine = await Product.$getSearchEngine()
  if (engine instanceof MemorySearchEngine) engine.reset()
}

async function createIndexedProduct(
  title: string,
  status: 'draft' | 'active' = 'active'
): Promise<Product> {
  const productService = await app.container.make(ProductService)
  return productService.create({
    title,
    description: null,
    status,
    price: 12,
    options: [],
  })
}

test.group('MemorySearchEngine paginate', (group) => {
  group.each.setup(async () => {
    await resetMemoryIndex()
    return testUtils.db().withGlobalTransaction()
  })
  group.each.timeout(10_000)

  test('returns model rows and Lucid pageName metadata', async ({ assert }) => {
    const mug = await createIndexedProduct('Search Mug Alpha')
    await createIndexedProduct('Search Mug Beta')
    await createIndexedProduct('Search Mug Gamma')

    const page = await Product.search('search mug').paginate(2, 1)

    assert.instanceOf(page, SimplePaginator)
    assert.equal(page.pageName, 'page')
    assert.equal(page.total, 3)
    assert.equal(page.currentPage, 1)
    assert.equal(page.perPage, 2)
    assert.equal(page.lastPage, 2)
    assert.lengthOf(page.all(), 2)
    assert.isTrue(page.all().every((row) => typeof row.id === 'string' && row.id.length > 0))
    assert.include(
      page.all().map((row) => row.title),
      mug.title
    )
    assert.containsSubset(page.getMeta(), {
      total: 3,
      perPage: 2,
      currentPage: 1,
      lastPage: 2,
      pageName: 'page',
    })
  })

  test('slices the second page of hits', async ({ assert }) => {
    await createIndexedProduct('Pager Lamp One')
    await createIndexedProduct('Pager Lamp Two')
    await createIndexedProduct('Pager Lamp Three')

    const page = await Product.search('pager lamp').paginate(2, 2)

    assert.equal(page.currentPage, 2)
    assert.equal(page.total, 3)
    assert.lengthOf(page.all(), 1)
    assert.isTrue(page.all().every((row) => typeof row.title === 'string'))
  })

  test('filters hits by status and returns an empty paginator when nothing matches', async ({
    assert,
  }) => {
    await createIndexedProduct('Status Cap Active', 'active')
    await createIndexedProduct('Status Cap Draft', 'draft')

    const active = await Product.search('status cap').where('status', 'active').paginate(10, 1)
    const missing = await Product.search('no-such-product-xyz').paginate(10, 1)

    assert.deepEqual(
      active.all().map((row) => row.title),
      ['Status Cap Active']
    )
    assert.equal(missing.total, 0)
    assert.lengthOf(missing.all(), 0)
    assert.equal(missing.pageName, 'page')
  })
})
