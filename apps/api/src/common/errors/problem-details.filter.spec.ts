import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'

import type { ArgumentsHost } from '@nestjs/common'

import type { HttpResponse } from '../http/http-types'
import { setLogSink } from '../logging/logger'
import { runWithRequestContext } from '../request-context/request-context'
import { ApiException } from './api-exception'
import { ProblemDetailsFilter } from './problem-details.filter'

afterEach(() => setLogSink())

function run(exception: unknown, requestId = 'req-12345678') {
  const headers: Record<string, string> = {}
  let sent: { status: number; body: Record<string, unknown> } | undefined
  const response = {
    setHeader: (name: string, value: string) => (headers[name] = value),
    status: (status: number) => ({
      json: (body: Record<string, unknown>) => (sent = { status, body }),
    }),
  } as unknown as HttpResponse
  const host = {
    switchToHttp: () => ({
      getRequest: () => ({ originalUrl: '/api/v1/users?token=abc', method: 'GET', headers: {} }),
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost
  runWithRequestContext({ requestId }, () => new ProblemDetailsFilter().catch(exception, host))
  assert.ok(sent)
  return { ...sent, headers }
}

test('writes problem+json with request id header and no query in instance', () => {
  const { status, body, headers } = run(new ApiException(404, 'NOT_FOUND'))
  assert.equal(status, 404)
  assert.match(headers['Content-Type'], /^application\/problem\+json/)
  assert.equal(headers['X-Request-Id'], 'req-12345678')
  assert.equal(body.instance, '/api/v1/users')
  assert.equal(body.requestId, 'req-12345678')
})
test('logs the stack of 500 errors on the server only', () => {
  const lines: string[] = []
  setLogSink((line) => lines.push(line))
  const { status, body } = run(new Error('boom: password=hunter2'))
  assert.equal(status, 500)
  assert.doesNotMatch(JSON.stringify(body), /boom|hunter2|stack/)
  assert.equal(lines.length, 1)
  const entry = JSON.parse(lines[0]) as { requestId: string; error: { stack: string } }
  assert.equal(entry.requestId, 'req-12345678')
  assert.match(entry.error.stack, /boom/)
})
test('does not log stack for client errors', () => {
  const lines: string[] = []
  setLogSink((line) => lines.push(line))
  run(new ApiException(409, 'CONFLICT'))
  assert.equal(lines.length, 0)
})
