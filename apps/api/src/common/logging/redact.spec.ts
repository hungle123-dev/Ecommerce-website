import assert from 'node:assert/strict'
import { test } from 'node:test'

import { redact, REDACTED } from './redact'

test('masks sensitive keys at any depth, case-insensitively', () => {
  const result = redact({
    email: 'a@b.c',
    Password: 'x',
    headers: { Authorization: 'Bearer abc', cookie: 'sid=1', accept: '*/*' },
    list: [{ refreshToken: 't' }],
  })
  assert.deepEqual(result, {
    email: 'a@b.c',
    Password: REDACTED,
    headers: { Authorization: REDACTED, cookie: REDACTED, accept: '*/*' },
    list: [{ refreshToken: REDACTED }],
  })
})
