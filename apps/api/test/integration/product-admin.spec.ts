import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import type { PrismaClient } from '../../src/generated/prisma/client'
import { createTestDatabase, type TestDatabase } from '../helpers/test-database'

let testDb: TestDatabase
let db: PrismaClient
let productId: string
let colorwayId: string

before(async () => {
  testDb = await createTestDatabase()
  db = testDb.db
  productId = (await db.product.create({ data: { name: 'P' }, select: { id: true } })).id
  colorwayId = (
    await db.colorway.create({
      data: { productId, slug: 'p-den', colorName: 'Đen', colorFamily: 'black', priceVnd: 1000 },
      select: { id: true },
    })
  ).id
})
after(async () => {
  await testDb.drop()
})

const exec = (sql: string) => db.$executeRawUnsafe(sql)
const rejects = (sql: string, text: string) =>
  assert.rejects(exec(sql), (error: Error) => {
    assert.ok(error.message.includes(text), `Không thấy "${text}" trong: ${error.message}`)
    return true
  })

test('product name cannot be blank', async () => {
  await rejects(
    `INSERT INTO products (id, name, updated_at) VALUES (gen_random_uuid(), '   ', now())`,
    'products_name_not_blank_check',
  )
})

test('colorway slug format, color name and version', async () => {
  const insert = (slug: string, color = 'Đen') =>
    `INSERT INTO colorways (id, product_id, slug, color_name, color_family, price_vnd, updated_at)
     VALUES (gen_random_uuid(), '${productId}', '${slug}', '${color}', 'black', 1000, now())`
  await rejects(insert('Velocity Đen'), 'colorways_slug_format_check')
  await rejects(insert('ok-slug', ' '), 'colorways_color_name_not_blank_check')
  await rejects(
    `UPDATE colorways SET version = 0 WHERE id = '${colorwayId}'`,
    'colorways_version_check',
  )
})

test('sku code format, size code not blank, new SKUs are active', async () => {
  const insert = (code: string, size = '42') =>
    `INSERT INTO skus (id, colorway_id, code, size_code, size_sort)
     VALUES (gen_random_uuid(), '${colorwayId}', '${code}', '${size}', 1)`
  await rejects(insert('vel-01-42'), 'skus_code_format_check')
  await rejects(insert('VEL 01'), 'skus_code_format_check')
  await rejects(insert('VEL-01-41', '  '), 'skus_size_code_not_blank_check')
  await exec(insert('VEL-01-42'))
  const sku = await db.sku.findUniqueOrThrow({ where: { code: 'VEL-01-42' } })
  assert.equal(sku.active, true)
})
