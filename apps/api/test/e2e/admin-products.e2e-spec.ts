import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'

import { PrismaService } from '../../src/infrastructure/database/prisma.service'
import { sessionFor, startServer, type TestServer } from './support'

let server: TestServer
let db: PrismaService
let staff: { cookie: string; accountId: string }
let inventoryStaff: { cookie: string; accountId: string }
const tag = randomUUID().slice(0, 8)
const productIds: string[] = []

interface Sku {
  id: string
  code: string
  sizeCode: string
  active: boolean
}
interface Colorway {
  id: string
  slug: string
  priceVnd: number
  compareAtVnd: number | null
  status: string
  version: number
  skus: Sku[]
}
interface Product {
  id: string
  name: string
  status: string
  version: number
  categoryId: string | null
  colorways: Colorway[]
}

before(async () => {
  server = await startServer()
  db = server.app.get(PrismaService)
  staff = await sessionFor(server, 'CATALOG')
  inventoryStaff = await sessionFor(server, 'INVENTORY')
})
after(async () => {
  // Dữ liệu test: xóa theo thứ tự SKU → màu → sản phẩm
  await db.sku.deleteMany({ where: { colorway: { productId: { in: productIds } } } })
  await db.colorway.deleteMany({ where: { productId: { in: productIds } } })
  await db.product.deleteMany({ where: { id: { in: productIds } } })
  await db.account.deleteMany({
    where: { id: { in: [staff.accountId, inventoryStaff.accountId] } },
  })
  await server.close()
})

const api = (path: string, init: RequestInit = {}, cookie = staff.cookie) =>
  fetch(server.url + '/api/v1' + path, {
    ...init,
    headers: { 'content-type': 'application/json', cookie, ...init.headers },
  })
const json = (body: unknown) => JSON.stringify(body)
const ifMatch = (version: number) => ({ 'if-match': '"' + version + '"' })
const codeOf = async (response: Response) => ((await response.json()) as { code: string }).code

async function newProduct(name = 'Test ' + tag): Promise<Product> {
  const response = await api('/admin/products', { method: 'POST', body: json({ name }) })
  assert.equal(response.status, 201)
  const product = (await response.json()) as Product
  productIds.push(product.id)
  return product
}
async function newColorway(productId: string, suffix: string, priceVnd = 1_990_000) {
  const response = await api('/admin/products/' + productId + '/colorways', {
    method: 'POST',
    body: json({
      slug: 'e2e-' + tag + '-' + suffix,
      colorName: 'Đen',
      colorFamily: 'black',
      priceVnd,
    }),
  })
  assert.equal(response.status, 201, await response.clone().text())
  return (await response.json()) as Colorway
}

test('product admin needs the catalog permission', async () => {
  assert.equal((await fetch(server.url + '/api/v1/admin/products')).status, 401)
  assert.equal((await api('/admin/products', {}, inventoryStaff.cookie)).status, 403)
})

test('a new product is a draft that customers do not see', async () => {
  const product = await newProduct()
  assert.equal(product.status, 'DRAFT')
  assert.equal(product.version, 1)
  const list = (await (await api('/admin/products?q=' + tag + '&status=DRAFT')).json()) as {
    items: Array<{ id: string }>
    total: number
  }
  assert.ok(list.items.some((item) => item.id === product.id))
  const invalid = await api('/admin/products', { method: 'POST', body: json({ name: '  ' }) })
  assert.equal(invalid.status, 400)
})

test('two tabs editing the same version: only one write wins, the other gets 412', async () => {
  const product = await newProduct()
  const [a, b] = await Promise.all([
    api('/admin/products/' + product.id, {
      method: 'PATCH',
      headers: ifMatch(1),
      body: json({ name: 'Tab một ' + tag }),
    }),
    api('/admin/products/' + product.id, {
      method: 'PATCH',
      headers: ifMatch(1),
      body: json({ name: 'Tab hai ' + tag }),
    }),
  ])
  assert.deepEqual([a.status, b.status].sort(), [200, 412])
  const winner = a.status === 200 ? a : b
  assert.equal(winner.headers.get('etag'), '"2"')
  const loser = a.status === 412 ? a : b
  assert.equal(await codeOf(loser), 'STALE_VERSION')
  const current = (await (await api('/admin/products/' + product.id)).json()) as Product
  assert.equal(current.version, 2)
  const missing = await api('/admin/products/' + product.id, {
    method: 'PATCH',
    body: json({ name: 'x' }),
  })
  assert.equal(missing.status, 428)
})

test('colorways have unique slugs and price rules, price changes are audited', async () => {
  const product = await newProduct()
  const colorway = await newColorway(product.id, 'black')
  const dup = await api('/admin/products/' + product.id + '/colorways', {
    method: 'POST',
    body: json({ slug: colorway.slug, colorName: 'Đen', colorFamily: 'black', priceVnd: 1000 }),
  })
  assert.equal(await codeOf(dup), 'SLUG_TAKEN')
  const badCompare = await api('/admin/colorways/' + colorway.id, {
    method: 'PATCH',
    headers: ifMatch(colorway.version),
    body: json({ compareAtVnd: 1_000_000 }),
  })
  assert.equal(badCompare.status, 400)
  const badFamily = await api('/admin/products/' + product.id + '/colorways', {
    method: 'POST',
    body: json({
      slug: 'e2e-' + tag + '-x',
      colorName: 'X',
      colorFamily: 'rainbow',
      priceVnd: 1000,
    }),
  })
  assert.equal(badFamily.status, 400)
  const fractional = await api('/admin/colorways/' + colorway.id, {
    method: 'PATCH',
    headers: ifMatch(colorway.version),
    body: json({ priceVnd: 1999.5 }),
  })
  assert.equal(fractional.status, 400)

  const repriced = await api('/admin/colorways/' + colorway.id, {
    method: 'PATCH',
    headers: ifMatch(colorway.version),
    body: json({ priceVnd: 1_790_000, compareAtVnd: 1_990_000 }),
  })
  assert.equal(repriced.status, 200)
  const updated = (await repriced.json()) as Colorway
  assert.equal(updated.version, 2)
  const stale = await api('/admin/colorways/' + colorway.id, {
    method: 'PATCH',
    headers: ifMatch(1),
    body: json({ priceVnd: 1 }),
  })
  assert.equal(stale.status, 412)
  const log = await db.auditLog.findFirst({
    where: { entityId: colorway.id, action: 'colorway.price_change' },
  })
  assert.deepEqual(log?.data, {
    from: { priceVnd: 1_990_000, compareAtVnd: null },
    to: { priceVnd: 1_790_000, compareAtVnd: 1_990_000 },
  })
  assert.equal(log?.actorAccountId, staff.accountId)
  // Đổi màu làm tăng phiên bản sản phẩm, tab đang mở sản phẩm sẽ nhận 412
  const product2 = (await (await api('/admin/products/' + product.id)).json()) as Product
  assert.ok(product2.version > product.version)
})

test('SKU codes are globally unique, sizes unique per colorway, and never reused', async () => {
  const product = await newProduct()
  const black = await newColorway(product.id, 'sku-black')
  const white = await newColorway(product.id, 'sku-white')
  const code = 'E2E-' + tag.toUpperCase() + '-42'
  const add = (colorwayId: string, body: unknown) =>
    api('/admin/colorways/' + colorwayId + '/skus', { method: 'POST', body: json(body) })

  const created = await add(black.id, { code: code.toLowerCase(), sizeCode: '42', sizeSort: 6 })
  assert.equal(created.status, 201)
  const sku = (await created.json()) as Sku
  assert.equal(sku.code, code, 'code is normalized to upper case')
  assert.equal(
    await codeOf(await add(white.id, { code, sizeCode: '42', sizeSort: 6 })),
    'SKU_CODE_TAKEN',
  )
  assert.equal(
    await codeOf(await add(black.id, { code: code + 'B', sizeCode: '42', sizeSort: 6 })),
    'SKU_SIZE_TAKEN',
  )
  const ok = await add(white.id, { code: code + 'W', sizeCode: '42', sizeSort: 6 })
  assert.equal(ok.status, 201, 'same size in another colorway is fine')

  const stop = await api('/admin/skus/' + sku.id, {
    method: 'PATCH',
    body: json({ active: false }),
  })
  assert.equal(stop.status, 200)
  assert.equal(((await stop.json()) as Sku).active, false)
  assert.equal(
    await codeOf(await add(white.id, { code, sizeCode: '43', sizeSort: 7 })),
    'SKU_CODE_TAKEN',
  )
  const detail = (await (await api('/admin/products/' + product.id)).json()) as Product
  assert.equal(detail.colorways.find((c) => c.id === black.id)?.skus[0].active, false)
})

test('archive keeps the product readable but blocks further edits', async () => {
  const product = await newProduct()
  const colorway = await newColorway(product.id, 'archive')
  const notPublished = await api('/admin/products/' + product.id + '/unpublish', {
    method: 'POST',
    headers: ifMatch(2),
  })
  assert.equal(await codeOf(notPublished), 'INVALID_STATUS')
  const archived = await api('/admin/products/' + product.id + '/archive', {
    method: 'POST',
    headers: ifMatch(2),
  })
  assert.equal(archived.status, 200)
  const body = (await archived.json()) as Product
  assert.equal(body.status, 'ARCHIVED')
  assert.equal(
    await codeOf(
      await api('/admin/products/' + product.id, {
        method: 'PATCH',
        headers: ifMatch(body.version),
        body: json({ name: 'x' }),
      }),
    ),
    'PRODUCT_ARCHIVED',
  )
  assert.equal(
    await codeOf(
      await api('/admin/colorways/' + colorway.id, {
        method: 'PATCH',
        headers: ifMatch(colorway.version),
        body: json({ colorName: 'x' }),
      }),
    ),
    'PRODUCT_ARCHIVED',
  )
  assert.equal((await api('/admin/products/' + product.id)).status, 200)
})
