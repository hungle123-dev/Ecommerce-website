import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { AuditService } from '../audit/audit.service'
import type { CatalogRepository } from './catalog.repository'
import { CatalogService } from './catalog.service'

type Row = { id: string; parentId: string | null; name: string; slug: string; visible: boolean }
const row = (id: string, parentId: string | null, slug: string, visible = true): Row => ({
  id,
  parentId,
  name: slug.toUpperCase(),
  slug,
  visible,
})
const serviceOf = (rows: Row[]) =>
  new CatalogService(
    { listCategories: () => Promise.resolve(rows) } as unknown as CatalogRepository,
    {} as AuditService,
  )

test('categoryTree nests children and builds paths in repository order', async () => {
  const { items } = await serviceOf([
    row('1', null, 'giay'),
    row('2', '1', 'running'),
    row('3', null, 'phu-kien'),
  ]).categoryTree()
  assert.deepEqual(
    items.map((n) => n.path),
    ['giay', 'phu-kien'],
  )
  assert.deepEqual(
    items[0].children.map((n) => n.path),
    ['giay/running'],
  )
  assert.deepEqual(items[1].children, [])
})

test('categoryTree drops hidden nodes together with all their descendants', async () => {
  const { items } = await serviceOf([
    row('1', null, 'giay', false),
    row('2', '1', 'running'),
    row('3', '2', 'trail'),
    row('4', null, 'phu-kien'),
    row('5', '4', 'mu', false),
  ]).categoryTree()
  assert.deepEqual(
    items.map((n) => n.slug),
    ['phu-kien'],
  )
  assert.deepEqual(items[0].children, [])
})

test('categoryTree of an empty table is an empty list, not an error', async () => {
  assert.deepEqual(await serviceOf([]).categoryTree(), { items: [] })
})
