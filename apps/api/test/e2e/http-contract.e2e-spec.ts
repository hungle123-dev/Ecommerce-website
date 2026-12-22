import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'

import { CatalogService } from '../../src/modules/catalog/catalog.service'
import { startServer, type TestServer } from './support'

let server: TestServer
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

before(async () => {
  server = await startServer()
})
after(async () => {
  await server.close()
})

const api = (path: string, init?: RequestInit) => fetch(server.url + '/api/v1' + path, init)
async function problemOf(response: Response, status: number, code: string) {
  assert.equal(response.status, status)
  assert.match(response.headers.get('content-type') ?? '', /^application\/problem\+json/)
  const body = (await response.json()) as Record<string, unknown>
  assert.equal(body.status, status)
  assert.equal(body.code, code)
  assert.equal(typeof body.type, 'string')
  assert.equal(typeof body.title, 'string')
  assert.equal(typeof body.detail, 'string')
  assert.equal(typeof body.instance, 'string')
  assert.equal(body.requestId, response.headers.get('x-request-id'))
  assert.doesNotMatch(JSON.stringify(body), /stack|prisma|select |at .*\.js/i)
  return body
}

test('malformed JSON is a 400 VALIDATION_FAILED problem', async () => {
  await problemOf(
    await api('/categories/tree', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not json',
    }),
    400,
    'VALIDATION_FAILED',
  )
})

test('category tree is public and returns nested visible categories', async () => {
  const response = await api('/categories/tree')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('content-type') ?? '', /^application\/json/)
  const body = (await response.json()) as { items: Array<{ path: string; children: unknown[] }> }
  assert.ok(Array.isArray(body.items))
  for (const node of body.items) {
    assert.equal(typeof node.path, 'string')
    assert.ok(Array.isArray(node.children))
  }
})

test('unknown category route returns 404 NOT_FOUND', async () => {
  await problemOf(await api('/categories/' + randomUUID()), 404, 'NOT_FOUND')
})

test('unknown route returns a 404 problem with a request id', async () => {
  const response = await fetch(server.url + '/api/v1/does-not-exist?token=secret')
  const body = await problemOf(response, 404, 'NOT_FOUND')
  assert.equal(body.instance, '/api/v1/does-not-exist')
})

test('every response carries X-Request-Id, success and failure alike', async () => {
  for (const path of [
    '/health',
    '/health/ready',
    '/categories/tree',
    '/categories/' + randomUUID(),
    '/nope',
  ]) {
    const id = (await api(path)).headers.get('x-request-id')
    assert.match(id ?? '', UUID, path)
  }
})

test('a valid client request id is echoed and a bad one is replaced', async () => {
  const sent = 'client-req-' + randomUUID()
  const echoed = await api('/categories/' + randomUUID(), { headers: { 'X-Request-Id': sent } })
  assert.equal(echoed.headers.get('x-request-id'), sent)
  assert.equal(((await echoed.json()) as { requestId: string }).requestId, sent)

  for (const bad of ['x', 'a'.repeat(200), 'has spaces and <tags>']) {
    const replaced = (await api('/health', { headers: { 'X-Request-Id': bad } })).headers.get(
      'x-request-id',
    )
    assert.notEqual(replaced, bad)
    assert.match(replaced ?? '', UUID)
  }
})

test('the same request id appears in the response and the structured log', async () => {
  const sent = 'trace-' + randomUUID()
  await api('/categories/' + randomUUID(), { headers: { 'X-Request-Id': sent } })
  await new Promise((resolve) => setImmediate(resolve))
  const entry = server.logs.find(
    (line) => line.requestId === sent && line.message === 'http_request',
  )
  assert.ok(entry, 'log line for the request')
  assert.equal(entry.method, 'GET')
  assert.equal(entry.status, 404)
  assert.equal(typeof entry.durationMs, 'number')
})

test('unexpected errors become a generic 500 and the details stay in the log', async () => {
  const catalog = server.app.get(CatalogService)
  const original = catalog.categoryTree.bind(catalog)
  catalog.categoryTree = () => {
    throw new Error('select * from "users" failed: password authentication for db-admin')
  }
  try {
    const response = await api('/categories/tree')
    const body = await problemOf(response, 500, 'INTERNAL_ERROR')
    assert.doesNotMatch(JSON.stringify(body), /select|password|db-admin|stack/i)
    const requestId = response.headers.get('x-request-id')
    const failure = server.logs.find(
      (line) => line.requestId === requestId && line.message === 'request_failed',
    )
    assert.ok(failure, 'server log keeps the real error')
    assert.match(JSON.stringify(failure), /select \* from/)
    assert.match(JSON.stringify(failure.error), /stack/)
  } finally {
    catalog.categoryTree = original
  }
})

test('liveness and readiness succeed with a working database', async () => {
  const live = await api('/health')
  assert.equal(live.status, 200)
  assert.deepEqual(await live.json(), { status: 'ok' })
  const ready = await api('/health/ready')
  assert.equal(ready.status, 200)
  assert.deepEqual(await ready.json(), { status: 'ready' })
})
