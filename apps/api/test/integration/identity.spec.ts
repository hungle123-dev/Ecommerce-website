import assert from 'node:assert/strict'
import { after, before, describe, test } from 'node:test'

import { roleId, seedRoles } from '../../prisma/seeds/roles.seed'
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

const quiet = async (fn: () => Promise<unknown>) => {
  const log = console.log
  console.log = () => undefined
  try {
    await fn()
  } finally {
    console.log = log
  }
}
const exec = (sql: string) => db.$executeRawUnsafe(sql)
const one = async <T>(sql: string) => (await db.$queryRawUnsafe<T[]>(sql))[0]
const rejects = (sql: string, constraint: string) =>
  assert.rejects(exec(sql), (error: Error) => {
    assert.ok(
      error.message.includes(constraint),
      `Không thấy "${constraint}" trong: ${error.message}`,
    )
    return true
  })
let counter = 0
async function newAccount() {
  counter++
  return (
    await one<{ id: string }>(
      `INSERT INTO accounts (id, email, updated_at)
       VALUES (gen_random_uuid(), 'user${counter}@example.com', now()) RETURNING id`,
    )
  ).id
}
const HASH = 'a'.repeat(64)

describe('identity: ràng buộc trong migration', () => {
  test('email lưu ở dạng chuẩn hóa và duy nhất', async () => {
    await rejects(
      `INSERT INTO accounts (id, email, updated_at) VALUES (gen_random_uuid(), 'Hoa@Example.com', now())`,
      'accounts_email_normalized_check',
    )
    await rejects(
      `INSERT INTO accounts (id, email, updated_at) VALUES (gen_random_uuid(), ' a@example.com', now())`,
      'accounts_email_normalized_check',
    )
    await rejects(
      `INSERT INTO accounts (id, email, updated_at) VALUES (gen_random_uuid(), '@example.com', now())`,
      'accounts_email_normalized_check',
    )
    await exec(
      `INSERT INTO accounts (id, email, updated_at) VALUES (gen_random_uuid(), 'dup@example.com', now())`,
    )
    await rejects(
      `INSERT INTO accounts (id, email, updated_at) VALUES (gen_random_uuid(), 'dup@example.com', now())`,
      'accounts_email_key',
    )
  })

  test('token chỉ lưu bản băm hex, hết hạn sau lúc tạo, dùng sau lúc tạo', async () => {
    const id = await newAccount()
    const insert = (hash: string, expires: string, used = 'NULL') =>
      `INSERT INTO auth_tokens (id, account_id, purpose, token_hash, expires_at, used_at)
       VALUES (gen_random_uuid(), '${id}', 'VERIFY_EMAIL', '${hash}', ${expires}, ${used})`
    await rejects(insert('Z'.repeat(64), "now() + interval '1 hour'"), 'auth_tokens_hash_hex_check')
    await rejects(insert(HASH, "now() - interval '1 hour'"), 'auth_tokens_expiry_check')
    await rejects(
      insert(HASH, "now() + interval '1 hour'", "now() - interval '1 hour'"),
      'auth_tokens_used_check',
    )
    await exec(insert(HASH, "now() + interval '1 hour'"))
    await rejects(insert(HASH, "now() + interval '1 hour'"), 'auth_tokens_token_hash_key')
  })

  test('số điện thoại hồ sơ và địa chỉ theo dạng Việt Nam', async () => {
    const id = await newAccount()
    await rejects(
      `INSERT INTO customer_profiles (account_id, phone) VALUES ('${id}', '12345')`,
      'customer_profiles_phone_check',
    )
    await exec(`INSERT INTO customer_profiles (account_id, phone) VALUES ('${id}', NULL)`)
    await rejects(
      `INSERT INTO addresses (id, account_id, full_name, phone, province_code, ward_code, street_line, updated_at)
       VALUES (gen_random_uuid(), '${id}', 'An', '+84901234567', '79', '1', 'Số 1', now())`,
      'addresses_phone_check',
    )
    await rejects(
      `INSERT INTO addresses (id, account_id, full_name, phone, province_code, ward_code, street_line, updated_at)
       VALUES (gen_random_uuid(), '${id}', '   ', '0901234567', '79', '1', 'Số 1', now())`,
      'addresses_text_check',
    )
  })

  test('mỗi tài khoản tối đa một địa chỉ mặc định', async () => {
    const id = await newAccount()
    const insert = (isDefault: boolean) =>
      `INSERT INTO addresses (id, account_id, full_name, phone, province_code, ward_code, street_line, is_default, updated_at)
       VALUES (gen_random_uuid(), '${id}', 'An', '0901234567', '79', '1', 'Số 1', ${isDefault}, now())`
    await exec(insert(true))
    await exec(insert(false))
    await rejects(insert(true), 'addresses_one_default_key')
  })
})

describe('identity: seed vai trò', () => {
  test('seed vai trò chạy lại không tạo bản ghi trùng, ADMIN có mọi quyền', async () => {
    await quiet(() => seedRoles(db))
    await quiet(() => seedRoles(db))
    assert.equal(await db.role.count(), 4)
    const permissions = await db.permission.count()
    const admin = await db.rolePermission.count({ where: { roleId: roleId('ADMIN') } })
    assert.equal(admin, permissions)
    const catalog = await db.rolePermission.findMany({
      where: { roleId: roleId('CATALOG') },
      select: { permissionCode: true },
    })
    assert.deepEqual(
      catalog.map((item) => item.permissionCode),
      ['catalog.write'],
    )
  })
})
