import assert from 'node:assert/strict'
import { test } from 'node:test'

import { hashToken, newToken } from './token'

test('new tokens are random, url safe, and stored only as a sha256 hex hash', () => {
  const a = newToken()
  const b = newToken()
  assert.notEqual(a.token, b.token)
  assert.match(a.token, /^[A-Za-z0-9_-]{43}$/)
  assert.match(a.hash, /^[0-9a-f]{64}$/)
  assert.equal(hashToken(a.token), a.hash)
})
