// Import này phải đứng đầu: nó đặt DATABASE_URL trỏ vào cổng không có dịch vụ trước khi app nạp env
import './db-down-env'

import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { startServer, type TestServer } from './support'

let server: TestServer

before(async () => {
  server = await startServer()
})
after(async () => {
  await server.close()
})

test('readiness returns 503 DEPENDENCY_UNAVAILABLE without leaking connection details', async () => {
  const response = await fetch(server.url + '/api/v1/health/ready')
  assert.equal(response.status, 503)
  assert.match(response.headers.get('content-type') ?? '', /^application\/problem\+json/)
  assert.ok(response.headers.get('x-request-id'))
  const text = await response.text()
  const body = JSON.parse(text) as { code: string; status: number }
  assert.equal(body.code, 'DEPENDENCY_UNAVAILABLE')
  assert.equal(body.status, 503)
  assert.doesNotMatch(text, /hunter2|nobody|127\.0\.0\.1|ECONNREFUSED|postgres/i)
})

test('liveness stays up while the database is down', async () => {
  const response = await fetch(server.url + '/api/v1/health')
  assert.equal(response.status, 200)
})
