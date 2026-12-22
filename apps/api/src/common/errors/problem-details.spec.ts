import assert from 'node:assert/strict'
import { test } from 'node:test'

import { BadRequestException, NotFoundException } from '@nestjs/common'

import { ApiException } from './api-exception'
import { defaultCodeFor } from './error-codes'
import { buildProblem } from './problem-details'

const build = (error: unknown) => buildProblem(error, '/api/v1/x', 'req-12345678')

test('ApiException keeps its own status, code, detail and field errors', () => {
  const errors = [{ field: 'email', message: 'email must be an email' }]
  const problem = build(new ApiException(400, 'VALIDATION_FAILED', 'Sai dữ liệu', { errors }))
  assert.equal(problem.status, 400)
  assert.equal(problem.code, 'VALIDATION_FAILED')
  assert.equal(problem.detail, 'Sai dữ liệu')
  assert.deepEqual(problem.errors, errors)
  assert.equal(problem.instance, '/api/v1/x')
  assert.equal(problem.requestId, 'req-12345678')
  assert.equal(problem.type, 'urn:strideshop:problem:validation-failed')
})
test('ApiException without detail falls back to the default text of its status', () => {
  assert.equal(build(new ApiException(409, 'EMAIL_ALREADY_USED')).detail.length > 0, true)
})
test('Nest HttpException maps to the default code and never echoes its message', () => {
  const problem = build(new NotFoundException('Cannot GET /secret/table_users'))
  assert.equal(problem.status, 404)
  assert.equal(problem.code, 'NOT_FOUND')
  assert.doesNotMatch(JSON.stringify(problem), /secret|table_users/)
  assert.equal(
    build(new BadRequestException('Validation failed (uuid is expected)')).code,
    'VALIDATION_FAILED',
  )
})
test('unknown errors become a generic 500 without leaking internals', () => {
  const error = new Error('select * from users where password = $1 failed at /srv/app/db.js')
  const problem = build(error)
  assert.equal(problem.status, 500)
  assert.equal(problem.code, 'INTERNAL_ERROR')
  const body = JSON.stringify(problem)
  assert.doesNotMatch(body, /select|password|\/srv|stack/i)
  assert.equal('errors' in problem, false)
})
test('4xx errors from body parsing become client errors', () => {
  const parseError = Object.assign(new SyntaxError('Unexpected token'), { status: 400 })
  const problem = build(parseError)
  assert.equal(problem.status, 400)
  assert.equal(problem.code, 'VALIDATION_FAILED')
  assert.doesNotMatch(JSON.stringify(problem), /Unexpected token/)
})
test('default code table follows chapter 08', () => {
  assert.deepEqual([400, 401, 403, 404, 409, 412, 429, 500, 503].map(defaultCodeFor), [
    'VALIDATION_FAILED',
    'SESSION_REQUIRED',
    'FORBIDDEN',
    'NOT_FOUND',
    'CONFLICT',
    'STALE_VERSION',
    'TOO_MANY_REQUESTS',
    'INTERNAL_ERROR',
    'DEPENDENCY_UNAVAILABLE',
  ])
})
