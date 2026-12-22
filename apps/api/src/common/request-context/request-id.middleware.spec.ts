import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { HttpRequest, HttpResponse } from '../http/http-types'
import { currentRequestId } from './request-context'
import { requestIdMiddleware, resolveRequestId } from './request-id.middleware'

function run(header?: string) {
  const headers: Record<string, string> = {}
  let seenInside: string | undefined
  requestIdMiddleware(
    { headers: { 'x-request-id': header } } as unknown as HttpRequest,
    {
      setHeader: (name: string, value: string) => (headers[name] = value),
    } as unknown as HttpResponse,
    () => {
      seenInside = currentRequestId()
    },
  )
  return { id: headers['X-Request-Id'], seenInside }
}

test('keeps a valid client request id and exposes it in the context', () => {
  const { id, seenInside } = run('client-id-12345')
  assert.equal(id, 'client-id-12345')
  assert.equal(seenInside, 'client-id-12345')
})
test('always sets a header, generating a UUID when the client sends none', () => {
  const { id } = run(undefined)
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-/)
})
test('replaces unsafe, too short or too long ids', () => {
  for (const bad of [
    'short',
    'has space in it 123',
    'line\nbreak-12345',
    'a'.repeat(65),
    '<script>12345',
  ]) {
    const id = resolveRequestId(bad)
    assert.notEqual(id, bad)
    assert.match(id, /^[0-9a-f-]{36}$/)
  }
  assert.match(resolveRequestId(['a', 'b']), /^[0-9a-f-]{36}$/)
})
test('context is empty outside a request', () => {
  assert.equal(currentRequestId(), undefined)
})
