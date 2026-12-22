import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'

import { seedCategories } from '../../prisma/seeds/categories.seed'
import { seedCollections } from '../../prisma/seeds/collections.seed'
import { seedInventory } from '../../prisma/seeds/inventory.seed'
import { seedProducts } from '../../prisma/seeds/products.seed'
import type { PrismaClient } from '../../src/generated/prisma/client'
import { createTestDatabase, type TestDatabase } from '../helpers/test-database'

let testDb: TestDatabase
let db: PrismaClient

before(async () => {
  testDb = await createTestDatabase()
  db = testDb.db
})
after(async () => {
  await testDb.drop()
})

const quiet = async (fn: () => Promise<void>) => {
  const log = console.log
  console.log = () => undefined
  try {
    await fn()
  } finally {
    console.log = log
  }
}
const seedAll = () =>
  quiet(async () => {
    await seedCategories(db)
    await seedCollections(db)
    await seedProducts(db)
    await seedInventory(db)
  })
const exec = (sql: string) => db.$executeRawUnsafe(sql)
const one = async <T>(sql: string) => (await db.$queryRawUnsafe<T[]>(sql))[0]
const uuid = () => 'gen_random_uuid()'

// Mỗi ca phải bị DB từ chối và nêu đúng tên ràng buộc, để biết ràng buộc nào bị mất
const rejects = (sql: string, constraint: string) =>
  assert.rejects(exec(sql), (error: Error) => {
    assert.ok(
      error.message.includes(constraint),
      `Không thấy "${constraint}" trong: ${error.message}`,
    )
    return true
  })

async function newColorway(slug: string, price = 1000) {
  const productId = (
    await one<{ id: string }>(
      `INSERT INTO products (id, name) VALUES (${uuid()}, 'Test ${slug}') RETURNING id`,
    )
  ).id
  return (
    await one<{ id: string }>(
      `INSERT INTO colorways (id, product_id, slug, color_name, color_family, price_vnd)
       VALUES (${uuid()}, '${productId}', '${slug}', 'Đen', 'black', ${price}) RETURNING id`,
    )
  ).id
}

describe('migration từ database trống', () => {
  test('mọi bảng của catalog và tồn kho tồn tại, bảng mẫu User đã bị gỡ', async () => {
    const rows = await db.$queryRawUnsafe<{ tablename: string }[]>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
    )
    const tables = rows.map((r) => r.tablename)
    for (const name of [
      'categories',
      'products',
      'collections',
      'product_collections',
      'colorways',
      'skus',
      'stock_items',
      'stock_movements',
    ]) {
      assert.ok(tables.includes(name), `Thiếu bảng ${name}`)
    }
    assert.ok(!tables.includes('User'), 'Bảng User phải đã được bỏ')
  })

  test('schema.prisma khớp với kết quả của các migration (không lệch, không mất index)', () => {
    assert.equal(testDb.schemaDriftExitCode(), 0)
  })
})

describe('ràng buộc CHECK', () => {
  test('reserved không được vượt on_hand', async () => {
    const colorwayId = await newColorway('check-reserved')
    const sku = await one<{ id: string }>(
      `INSERT INTO skus (id, colorway_id, code, size_code, size_sort)
       VALUES (${uuid()}, '${colorwayId}', 'CHK-RES-1', '42', 42) RETURNING id`,
    )
    await rejects(
      `INSERT INTO stock_items (sku_id, on_hand, reserved) VALUES ('${sku.id}', 1, 2)`,
      'stock_items_reserved_within_on_hand_check',
    )
    await rejects(
      `INSERT INTO stock_items (sku_id, on_hand, reserved) VALUES ('${sku.id}', 5, -1)`,
      'stock_items_reserved_within_on_hand_check',
    )
    await rejects(
      `INSERT INTO stock_items (sku_id, on_hand, reserved) VALUES ('${sku.id}', -1, 0)`,
      'stock_items_reserved_within_on_hand_check',
    )
    await exec(`INSERT INTO stock_items (sku_id, on_hand, reserved) VALUES ('${sku.id}', 5, 5)`)
    await rejects(
      `UPDATE stock_items SET on_hand = 4 WHERE sku_id = '${sku.id}'`,
      'stock_items_reserved_within_on_hand_check',
    )
  })

  test('giá bán phải dương', async () => {
    const productId = (
      await one<{ id: string }>(
        `INSERT INTO products (id, name) VALUES (${uuid()}, 'P') RETURNING id`,
      )
    ).id
    for (const price of [0, -5]) {
      await rejects(
        `INSERT INTO colorways (id, product_id, slug, color_name, color_family, price_vnd)
         VALUES (${uuid()}, '${productId}', 'check-price-${price}', 'Đen', 'black', ${price})`,
        'colorways_price_vnd_positive_check',
      )
    }
  })

  test('giá tham chiếu rỗng hoặc lớn hơn giá bán', async () => {
    const productId = (
      await one<{ id: string }>(
        `INSERT INTO products (id, name) VALUES (${uuid()}, 'P') RETURNING id`,
      )
    ).id
    const insert = (slug: string, compare: string) =>
      `INSERT INTO colorways (id, product_id, slug, color_name, color_family, price_vnd, compare_at_vnd)
       VALUES (${uuid()}, '${productId}', '${slug}', 'Đen', 'black', 1000, ${compare})`
    await rejects(insert('cmp-equal', '1000'), 'colorways_compare_at_vnd_check')
    await rejects(insert('cmp-lower', '900'), 'colorways_compare_at_vnd_check')
    await exec(insert('cmp-null', 'NULL'))
    await exec(insert('cmp-higher', '1200'))
  })

  test('danh mục không là cha của chính nó', async () => {
    await rejects(
      `INSERT INTO categories (id, parent_id, name, slug)
       VALUES ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Loop', 'loop')`,
      'categories_not_own_parent_check',
    )
  })

  test('mỗi dòng lịch sử kho phải đổi ít nhất một số dư', async () => {
    const colorwayId = await newColorway('check-movement')
    const sku = await one<{ id: string }>(
      `INSERT INTO skus (id, colorway_id, code, size_code, size_sort)
       VALUES (${uuid()}, '${colorwayId}', 'CHK-MOV-1', '42', 42) RETURNING id`,
    )
    await exec(`INSERT INTO stock_items (sku_id) VALUES ('${sku.id}')`)
    await rejects(
      `INSERT INTO stock_movements (id, sku_id, delta_on_hand, delta_reserved, reason, actor, operation_ref)
       VALUES (${uuid()}, '${sku.id}', 0, 0, 'TEST', 'test', 'zero')`,
      'stock_movements_nonzero_check',
    )
  })
})

describe('ràng buộc duy nhất', () => {
  test('slug danh mục gốc duy nhất dù parent_id rỗng', async () => {
    const insert = (slug: string, parent: string) =>
      `INSERT INTO categories (id, parent_id, name, slug) VALUES (${uuid()}, ${parent}, 'N', '${slug}')`
    await exec(insert('root-a', 'NULL'))
    await rejects(insert('root-a', 'NULL'), 'categories_root_slug_key')
  })

  test('slug danh mục duy nhất trong cùng cha, khác cha thì được trùng', async () => {
    const parents: string[] = []
    for (const slug of ['parent-1', 'parent-2']) {
      const row = await one<{ id: string }>(
        `INSERT INTO categories (id, name, slug) VALUES (${uuid()}, 'P', '${slug}') RETURNING id`,
      )
      parents.push(row.id)
    }
    const child = (parent: string) =>
      `INSERT INTO categories (id, parent_id, name, slug) VALUES (${uuid()}, '${parent}', 'C', 'same')`
    await exec(child(parents[0]))
    await rejects(child(parents[0]), 'categories_parent_id_slug_key')
    await exec(child(parents[1]))
  })

  test('slug màu duy nhất', async () => {
    await newColorway('dup-colorway')
    await assert.rejects(newColorway('dup-colorway'), /colorways_slug_key/)
  })

  test('mã SKU duy nhất toàn hệ thống, cỡ duy nhất trong cùng màu', async () => {
    const a = await newColorway('sku-a')
    const b = await newColorway('sku-b')
    const insert = (colorway: string, code: string, size: string) =>
      `INSERT INTO skus (id, colorway_id, code, size_code, size_sort)
       VALUES (${uuid()}, '${colorway}', '${code}', '${size}', 42)`
    await exec(insert(a, 'DUP-1', '42'))
    await rejects(insert(b, 'DUP-1', '42'), 'skus_code_key')
    await rejects(insert(a, 'DUP-2', '42'), 'skus_colorway_id_size_code_key')
    await exec(insert(b, 'DUP-3', '42'))
  })

  test('mỗi cặp (collection, product) duy nhất', async () => {
    const collection = await one<{ id: string }>(
      `INSERT INTO collections (id, name, slug) VALUES (${uuid()}, 'C', 'dup-pair') RETURNING id`,
    )
    const product = await one<{ id: string }>(
      `INSERT INTO products (id, name) VALUES (${uuid()}, 'P') RETURNING id`,
    )
    const link = `INSERT INTO product_collections (collection_id, product_id) VALUES ('${collection.id}', '${product.id}')`
    await exec(link)
    await rejects(link, 'product_collections_pkey')
  })

  test('khóa chống lặp của lịch sử kho theo operation_ref + SKU + lý do', async () => {
    const colorwayId = await newColorway('dedupe-movement')
    const sku = await one<{ id: string }>(
      `INSERT INTO skus (id, colorway_id, code, size_code, size_sort)
       VALUES (${uuid()}, '${colorwayId}', 'DED-1', '42', 42) RETURNING id`,
    )
    await exec(`INSERT INTO stock_items (sku_id) VALUES ('${sku.id}')`)
    const move = (ref: string, reason: string) =>
      `INSERT INTO stock_movements (id, sku_id, delta_on_hand, reason, actor, operation_ref)
       VALUES (${uuid()}, '${sku.id}', 1, '${reason}', 'test', '${ref}')`
    await exec(move('order-1', 'SALE'))
    await rejects(move('order-1', 'SALE'), 'stock_movements_operation_ref_sku_id_reason_key')
    await exec(move('order-1', 'RETURN'))
    await exec(move('order-2', 'SALE'))
  })
})

describe('seed', () => {
  const counts = async () => ({
    categories: await db.category.count(),
    collections: await db.collection.count(),
    productCollections: await db.productCollection.count(),
    products: await db.product.count(),
    colorways: await db.colorway.count(),
    skus: await db.sku.count(),
    stockItems: await db.stockItem.count(),
    movements: await db.stockMovement.count(),
  })
  const onHandBySku = async () => {
    const rows = await db.$queryRawUnsafe<{ code: string; on_hand: number; reserved: number }[]>(
      `SELECT s.code, i.on_hand, i.reserved FROM skus s JOIN stock_items i ON i.sku_id = s.id ORDER BY s.code`,
    )
    return new Map(rows.map((r) => [r.code, r.on_hand]))
  }

  test('dữ liệu mẫu đúng bộ ở chương 01', async () => {
    await db.$executeRawUnsafe(
      'TRUNCATE products, categories, collections, colorways, skus, stock_items, stock_movements, product_collections CASCADE',
    )
    await seedAll()
    const stock = await onHandBySku()
    assert.equal(stock.get('V01-BLK-42'), 0)
    assert.equal(stock.get('V01-WHT-42'), 10)
    assert.equal(stock.get('V01-RED-42'), 1)
    const colorways = await db.colorway.findMany({
      where: { slug: { startsWith: 'velocity-01-' } },
      select: {
        slug: true,
        priceVnd: true,
        compareAtVnd: true,
        skus: { select: { sizeCode: true } },
      },
    })
    const price = Object.fromEntries(colorways.map((c) => [c.slug, c.priceVnd]))
    assert.deepEqual(price, {
      'velocity-01-den': 2_000_000,
      'velocity-01-trang': 2_000_000,
      'velocity-01-do': 2_200_000,
    })
    assert.ok(colorways.some((c) => c.compareAtVnd !== null))
    for (const c of colorways) {
      assert.deepEqual(c.skus.map((s) => s.sizeCode).sort(), ['40', '41', '42'])
    }
    const tee = await db.sku.findUniqueOrThrow({
      where: { code: 'TEE-BLK-M' },
      select: { colorway: { select: { priceVnd: true } } },
    })
    assert.equal(tee.colorway.priceVnd, 500_000)
    assert.ok(await db.sku.findUnique({ where: { code: 'CAP-BLK-ONE' } }))
    const root = await db.category.findFirstOrThrow({
      where: { slug: 'giay', parentId: null },
      include: { children: true },
    })
    assert.deepEqual(
      root.children.map((c) => c.slug),
      ['running'],
    )
  })

  test('chạy seed lần hai không tạo thêm bản ghi', async () => {
    const before = await counts()
    await seedAll()
    assert.deepEqual(await counts(), before)
  })

  test('bán giả lập rồi seed lại không đổi on_hand', async () => {
    const sku = await db.sku.findUniqueOrThrow({ where: { code: 'V01-WHT-42' } })
    // Bán 3 đôi như một use case thật: giảm tồn và ghi lịch sử trong cùng transaction
    await db.$transaction(async (tx) => {
      const updated = await tx.$executeRaw`
        UPDATE stock_items SET on_hand = on_hand - 3, version = version + 1
        WHERE sku_id = ${sku.id}::uuid AND on_hand - reserved >= 3`
      assert.equal(updated, 1)
      await tx.stockMovement.create({
        data: {
          skuId: sku.id,
          deltaOnHand: -3,
          reason: 'SALE',
          actor: 'test',
          operationRef: 'order-test-1',
        },
      })
    })
    const before = await onHandBySku()
    assert.equal(before.get('V01-WHT-42'), 7)
    await seedAll()
    assert.deepEqual(await onHandBySku(), before)
  })

  test('tổng stock_movement bằng số dư stock_item cho mọi SKU', async () => {
    const mismatches = await db.$queryRawUnsafe<{ code: string }[]>(
      `SELECT s.code FROM skus s
       JOIN stock_items i ON i.sku_id = s.id
       LEFT JOIN (
         SELECT sku_id, SUM(delta_on_hand) AS on_hand, SUM(delta_reserved) AS reserved
         FROM stock_movements GROUP BY sku_id
       ) m ON m.sku_id = s.id
       WHERE i.on_hand <> COALESCE(m.on_hand, 0) OR i.reserved <> COALESCE(m.reserved, 0)`,
    )
    assert.deepEqual(mismatches, [])
  })
})
