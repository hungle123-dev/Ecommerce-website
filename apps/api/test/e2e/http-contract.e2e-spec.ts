import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'

import { UsersService } from '../../src/modules/users/users.service'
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
const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const newUser = () => ({
  name: 'E2E Contract',
  email: randomUUID() + '@example.com',
  role: 'MEMBER',
  active: true,
})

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

test('invalid body returns 400 VALIDATION_FAILED with per-field errors', async () => {
  const body = await problemOf(
    await api('/users', json({ ...newUser(), email: 'invalid' })),
    400,
    'VALIDATION_FAILED',
  )
  assert.deepEqual(body.errors, [{ field: 'email', message: 'email must be an email' }])
})

test('unknown properties are rejected with a field error', async () => {
  const body = await problemOf(
    await api('/users', json({ ...newUser(), extra: true })),
    400,
    'VALIDATION_FAILED',
  )
  const errors = body.errors as Array<{ field: string }>
  assert.ok(errors.some((error) => error.field === 'extra'))
})

test('malformed JSON and malformed ids are 400 problems', async () => {
  await problemOf(
    await api('/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not json',
    }),
    400,
    'VALIDATION_FAILED',
  )
  await problemOf(await api('/users/not-a-uuid'), 400, 'VALIDATION_FAILED')
})

test('unknown user id returns 404 NOT_FOUND', async () => {
  await problemOf(await api('/users/' + randomUUID()), 404, 'NOT_FOUND')
})

test('duplicate email returns 409 EMAIL_ALREADY_USED', async () => {
  const user = newUser()
  const created = await api('/users', json(user))
  assert.equal(created.status, 201)
  const { id } = (await created.json()) as { id: string }
  try {
    await problemOf(
      await api('/users', json({ ...user, email: user.email.toUpperCase() })),
      409,
      'EMAIL_ALREADY_USED',
    )
  } finally {
    assert.equal((await api('/users/' + id, { method: 'DELETE' })).status, 204)
  }
})

test('unknown route returns a 404 problem with a request id', async () => {
  const response = await fetch(server.url + '/api/v1/does-not-exist?token=secret')
  const body = await problemOf(response, 404, 'NOT_FOUND')
  assert.equal(body.instance, '/api/v1/does-not-exist')
})

test('every response carries X-Request-Id, success and failure alike', async () => {
  for (const path of ['/health', '/health/ready', '/users', '/users/' + randomUUID(), '/nope']) {
    const id = (await api(path)).headers.get('x-request-id')
    assert.match(id ?? '', UUID, path)
  }
})

test('a valid client request id is echoed and a bad one is replaced', async () => {
  const sent = 'client-req-' + randomUUID()
  const echoed = await api('/users/' + randomUUID(), { headers: { 'X-Request-Id': sent } })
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
  await api('/users/' + randomUUID(), { headers: { 'X-Request-Id': sent } })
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
  const users = server.app.get(UsersService)
  const original = users.list.bind(users)
  users.list = () => {
    throw new Error('select * from "users" failed: password authentication for db-admin')
  }
  try {
    const response = await api('/users')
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
    users.list = original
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
