import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'

import { PrismaService } from '../../src/infrastructure/database/prisma.service'
import { sessionFor, startServer, type TestServer } from './support'

let server: TestServer
let db: PrismaService
let admin: { cookie: string; accountId: string }
let catalogStaff: { cookie: string; accountId: string }
let customer: { cookie: string; accountId: string }
const accounts: string[] = []
const prefix = 'e2e-' + randomUUID().slice(0, 8)

interface Item {
  id: string
  parentId: string | null
  slug: string
  path: string
  depth: number
  visible: boolean
  effectiveVisible: boolean
  displayOrder: number
  version: number
}

before(async () => {
  server = await startServer()
  db = server.app.get(PrismaService)
  admin = await sessionFor(server, 'ADMIN')
  catalogStaff = await sessionFor(server, 'CATALOG')
  customer = await sessionFor(server, null)
  for (const session of [admin, catalogStaff, customer]) {
    accounts.push(session.accountId)
  }
})
after(async () => {
  // Xóa nhánh test từ lá lên gốc
  const rows = await db.category.findMany({ where: { slug: { startsWith: prefix } } })
  const remaining = new Set(rows.map((row) => row.id))
  while (remaining.size > 0) {
    for (const row of rows) {
      if (!remaining.has(row.id)) continue
      if (rows.some((other) => remaining.has(other.id) && other.parentId === row.id)) continue
      await db.category.delete({ where: { id: row.id } })
      remaining.delete(row.id)
    }
  }
  await db.account.deleteMany({ where: { id: { in: accounts } } })
  await server.close()
})

const api = (path: string, cookie: string, init: RequestInit = {}) =>
  fetch(server.url + '/api/v1' + path, {
    ...init,
    headers: { 'content-type': 'application/json', cookie, ...init.headers },
  })
async function create(slug: string, parentId: string | null = null): Promise<Item> {
  const response = await api('/admin/categories', admin.cookie, {
    method: 'POST',
    body: JSON.stringify({ parentId, name: 'Test ' + slug, slug: prefix + '-' + slug }),
  })
  assert.equal(response.status, 201, await response.clone().text())
  assert.equal(response.headers.get('etag'), '"1"')
  return (await response.json()) as Item
}
async function patch(item: Item, body: unknown, version = item.version) {
  return api('/admin/categories/' + item.id, admin.cookie, {
    method: 'PATCH',
    headers: { 'if-match': '"' + version + '"' },
    body: JSON.stringify(body),
  })
}
const codeOf = async (response: Response) => ((await response.json()) as { code: string }).code
async function adminItem(id: string): Promise<Item> {
  const { items } = (await (await api('/admin/categories', admin.cookie)).json()) as {
    items: Item[]
  }
  return items.find((item) => item.id === id) as Item
}
async function publicPaths(): Promise<string[]> {
  type Node = { path: string; children: Node[] }
  const { items } = (await (await fetch(server.url + '/api/v1/categories/tree')).json()) as {
    items: Node[]
  }
  const paths: string[] = []
  const walk = (nodes: Node[]) =>
    nodes.forEach((node) => (paths.push(node.path), walk(node.children)))
  walk(items)
  return paths
}

test('admin routes need a session and the catalog permission', async () => {
  assert.equal((await fetch(server.url + '/api/v1/admin/categories')).status, 401)
  assert.equal((await api('/admin/categories', customer.cookie)).status, 403)
  assert.equal((await api('/admin/categories', catalogStaff.cookie)).status, 200)
})

test('duplicate slug under the same parent is rejected, including two roots', async () => {
  const root = await create('dup')
  const again = await api('/admin/categories', admin.cookie, {
    method: 'POST',
    body: JSON.stringify({ name: 'Khác', slug: root.slug }),
  })
  assert.equal(again.status, 409)
  assert.equal(await codeOf(again), 'SLUG_TAKEN')
  const child = await create('dup', root.id)
  assert.equal(child.depth, 1)
  assert.equal(child.path, root.slug + '/' + child.slug)
})

test('moving a node under its descendant is rejected as a cycle', async () => {
  const a = await create('cycle-a')
  const b = await create('cycle-b', a.id)
  const c = await create('cycle-c', b.id)
  const response = await patch(a, { parentId: c.id })
  assert.equal(response.status, 409)
  assert.equal(await codeOf(response), 'CATEGORY_CYCLE')
  const self = await patch(a, { parentId: a.id })
  assert.equal(await codeOf(self), 'CATEGORY_CYCLE')
  assert.equal((await adminItem(a.id)).parentId, null)
})

test('a tree is limited to four levels, also when moving a subtree', async () => {
  const l0 = await create('deep-0')
  const l1 = await create('deep-1', l0.id)
  const l2 = await create('deep-2', l1.id)
  const l3 = await create('deep-3', l2.id)
  const tooDeep = await api('/admin/categories', admin.cookie, {
    method: 'POST',
    body: JSON.stringify({ parentId: l3.id, name: 'Cấp 5', slug: prefix + '-deep-4' }),
  })
  assert.equal(await codeOf(tooDeep), 'CATEGORY_TOO_DEEP')
  const other = await create('deep-other')
  const otherChild = await create('deep-other-child', other.id)
  const move = await patch(other, { parentId: l2.id })
  assert.equal(move.status, 409)
  assert.equal(await codeOf(move), 'CATEGORY_TOO_DEEP')
  assert.equal((await adminItem(otherChild.id)).depth, 1)
})

test('hiding a parent keeps the child setting, showing it again restores the branch', async () => {
  const parent = await create('hide-parent')
  const shown = await create('hide-shown', parent.id)
  const hiddenChild = await create('hide-own', parent.id)
  const hideChild = await patch(hiddenChild, { visible: false })
  assert.equal(hideChild.status, 200)

  const hideParent = await patch(parent, { visible: false })
  assert.equal(hideParent.status, 200)
  assert.equal(hideParent.headers.get('etag'), '"2"')
  let paths = await publicPaths()
  assert.ok(!paths.includes(parent.slug))
  assert.ok(!paths.includes(shown.path))
  const shownWhileHidden = await adminItem(shown.id)
  assert.equal(shownWhileHidden.visible, true)
  assert.equal(shownWhileHidden.effectiveVisible, false)

  const showParent = await patch(await adminItem(parent.id), { visible: true })
  assert.equal(showParent.status, 200)
  paths = await publicPaths()
  assert.ok(paths.includes(shown.path))
  assert.ok(!paths.includes(hiddenChild.path), 'child hidden on its own stays hidden')
  assert.equal((await adminItem(hiddenChild.id)).visible, false)
})

test('stale or missing If-Match is rejected so two tabs cannot both write', async () => {
  const item = await create('version')
  const [first, second] = await Promise.all([
    patch(item, { name: 'Tab một' }),
    patch(item, { name: 'Tab hai' }),
  ])
  assert.deepEqual([first.status, second.status].sort(), [200, 412])
  const missing = await api('/admin/categories/' + item.id, admin.cookie, {
    method: 'PATCH',
    body: JSON.stringify({ name: 'Không phiên bản' }),
  })
  assert.equal(missing.status, 428)
  assert.equal((await adminItem(item.id)).version, 2)
})

test('reorder sets a stable order and rejects a partial list', async () => {
  const parent = await create('order')
  const children = [
    await create('order-a', parent.id),
    await create('order-b', parent.id),
    await create('order-c', parent.id),
  ]
  const ids = children.map((child) => child.id).reverse()
  const partial = await api('/admin/categories/order', admin.cookie, {
    method: 'PUT',
    body: JSON.stringify({ parentId: parent.id, ids: ids.slice(1) }),
  })
  assert.equal(await codeOf(partial), 'CATEGORY_ORDER_MISMATCH')
  const ok = await api('/admin/categories/order', admin.cookie, {
    method: 'PUT',
    body: JSON.stringify({ parentId: parent.id, ids }),
  })
  assert.equal(ok.status, 200)
  const { items } = (await (await api('/admin/categories', admin.cookie)).json()) as {
    items: Item[]
  }
  assert.deepEqual(
    items.filter((item) => item.parentId === parent.id).map((item) => item.id),
    ids,
  )
})

test('a category with children cannot be deleted, a leaf can, and both are audited', async () => {
  const parent = await create('delete-parent')
  const leaf = await create('delete-leaf', parent.id)
  const blocked = await api('/admin/categories/' + parent.id, admin.cookie, {
    method: 'DELETE',
    headers: { 'if-match': '"1"' },
  })
  assert.equal(await codeOf(blocked), 'CATEGORY_IN_USE')
  const removed = await api('/admin/categories/' + leaf.id, admin.cookie, {
    method: 'DELETE',
    headers: { 'if-match': '"1"' },
  })
  assert.equal(removed.status, 204)
  const logs = await db.auditLog.findMany({
    where: { entityId: { in: [parent.id, leaf.id] } },
    orderBy: { createdAt: 'asc' },
  })
  assert.deepEqual(
    logs.map((log) => log.action),
    ['category.create', 'category.create', 'category.delete'],
  )
  assert.equal(logs[2].actorAccountId, admin.accountId)
  assert.ok(logs[2].requestId)
})
