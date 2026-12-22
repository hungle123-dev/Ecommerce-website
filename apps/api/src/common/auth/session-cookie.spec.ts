import assert from 'node:assert/strict'
import { test } from 'node:test'

import { readCookie, serializeSessionCookie, SESSION_COOKIE } from './session-cookie'

test('readCookie finds the named cookie among others', () => {
  assert.equal(readCookie('a=1; strideshop_session=abc%2Bd; b=2', SESSION_COOKIE), 'abc+d')
  assert.equal(readCookie(undefined, SESSION_COOKIE), undefined)
  assert.equal(readCookie('x_strideshop_session=1', SESSION_COOKIE), undefined)
  assert.equal(readCookie('strideshop_session=%E0%A4%A', SESSION_COOKIE), undefined)
})

test('session cookie is HttpOnly, SameSite=Lax and Secure only when asked', () => {
  const plain = serializeSessionCookie('t', { secure: false, maxAge: 60 })
  assert.match(plain, /HttpOnly/)
  assert.match(plain, /SameSite=Lax/)
  assert.doesNotMatch(plain, /Secure/)
  assert.match(serializeSessionCookie('t', { secure: true, maxAge: 60 }), /; Secure$/)
  assert.match(serializeSessionCookie('', { secure: false, maxAge: 0 }), /Max-Age=0.*Expires=/)
})
