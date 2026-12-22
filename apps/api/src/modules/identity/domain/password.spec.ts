import assert from 'node:assert/strict'
import { test } from 'node:test'

import { hashPassword, passwordPolicyError, verifyPassword } from './password'

test('hash then verify accepts the same password and rejects others', async () => {
  const stored = await hashPassword('mat-khau-dung')
  assert.match(stored, /^scrypt\$16384\$8\$1\$/)
  assert.equal(await verifyPassword('mat-khau-dung', stored), true)
  assert.equal(await verifyPassword('mat-khau-sai', stored), false)
  assert.notEqual(await hashPassword('mat-khau-dung'), stored, 'salt differs per hash')
})

test('verify rejects malformed hashes instead of throwing', async () => {
  assert.equal(await verifyPassword('x', 'bcrypt$abc'), false)
  assert.equal(await verifyPassword('x', ''), false)
})

test('password policy enforces length and non-blank', () => {
  assert.match(passwordPolicyError('short') ?? '', /ít nhất 8/)
  assert.match(passwordPolicyError('x'.repeat(129)) ?? '', /tối đa 128/)
  assert.match(passwordPolicyError(' '.repeat(10)) ?? '', /khoảng trắng/)
  assert.equal(passwordPolicyError('du-dai-roi'), null)
})
