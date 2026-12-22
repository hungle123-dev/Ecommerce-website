import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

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

const exec = (sql: string) => db.$executeRawUnsafe(sql)
const rejects = (sql: string, text: string) =>
  assert.rejects(exec(sql), (error: Error) => {
    assert.ok(error.message.includes(text), `Không thấy "${text}" trong: ${error.message}`)
    return true
  })
const insertLog = (action: string, data = "'{}'") =>
  `INSERT INTO audit_logs (id, action, entity_type, data) VALUES (gen_random_uuid(), '${action}', 'category', ${data})`

test('audit action follows <entity>.<verb> and data is a JSON object', async () => {
  await rejects(insertLog('Category Update'), 'audit_logs_action_format_check')
  await rejects(insertLog('category'), 'audit_logs_action_format_check')
  await rejects(insertLog('category.update', `'[1,2]'`), 'audit_logs_data_object_check')
  await exec(insertLog('category.update'))
})

test('audit logs are append-only', async () => {
  await exec(insertLog('category.create'))
  await rejects(`UPDATE audit_logs SET action = 'category.delete'`, 'append-only')
  await rejects(`DELETE FROM audit_logs`, 'append-only')
})

test('category slug format and non-blank name', async () => {
  const insert = (slug: string, name = 'Tên') =>
    `INSERT INTO categories (id, name, slug, updated_at) VALUES (gen_random_uuid(), '${name}', '${slug}', now())`
  await rejects(insert('Giày'), 'categories_slug_format_check')
  await rejects(insert('a--b'), 'categories_slug_format_check')
  await rejects(insert('-a'), 'categories_slug_format_check')
  await rejects(insert('ok-slug', '  '), 'categories_name_not_blank_check')
  await exec(insert('ok-slug-2'))
})
