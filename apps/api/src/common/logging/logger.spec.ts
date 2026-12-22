import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

import type { HttpRequest, HttpResponse } from '../http/http-types'
import { runWithRequestContext } from '../request-context/request-context'
import { log, setLogSink } from './logger'
import { requestLoggingMiddleware } from './request-logging.middleware'

afterEach(() => setLogSink())

test('log writes one JSON line with request id and redacted fields', () => {
  const lines: string[] = []
  setLogSink((line) => lines.push(line))
  runWithRequestContext({ requestId: 'req-12345678' }, () =>
    log('info', 'demo', { password: 'p', ok: 1 }),
  )
  assert.equal(lines.length, 1)
  const entry = JSON.parse(lines[0]) as Record<string, unknown>
  assert.equal(entry.requestId, 'req-12345678')
  assert.equal(entry.password, '[REDACTED]')
  assert.equal(entry.ok, 1)
})
test('request logging records method, path without query, status and duration', () => {
  const lines: string[] = []
  setLogSink((line) => lines.push(line))
  let finish = () => {}
  const response = {
    statusCode: 404,
    on: (_: string, listener: () => void) => (finish = listener),
  } as unknown as HttpResponse
  const request = { method: 'GET', originalUrl: '/api/v1/x?token=secret' } as HttpRequest
  runWithRequestContext({ requestId: 'req-12345678' }, () =>
    requestLoggingMiddleware(request, response, () => {}),
  )
  finish()
  const entry = JSON.parse(lines[0]) as Record<string, unknown>
  assert.equal(entry.method, 'GET')
  assert.equal(entry.path, '/api/v1/x')
  assert.equal(entry.status, 404)
  assert.equal(entry.level, 'warn')
  assert.equal(entry.requestId, 'req-12345678')
  assert.equal(typeof entry.durationMs, 'number')
  assert.doesNotMatch(lines[0], /secret/)
})
