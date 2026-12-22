import assert from 'node:assert/strict'
import { test } from 'node:test'

import { isAllowedOrigin } from './origin.guard'

const allowed = ['http://127.0.0.1:3100']

test('safe methods pass regardless of Origin', () => {
  assert.equal(isAllowedOrigin('GET', 'https://evil.example', allowed), true)
  assert.equal(isAllowedOrigin('head', 'https://evil.example', allowed), true)
})

test('unsafe methods need an allowed Origin when one is sent', () => {
  assert.equal(isAllowedOrigin('POST', 'http://127.0.0.1:3100', allowed), true)
  assert.equal(isAllowedOrigin('POST', 'https://evil.example', allowed), false)
  assert.equal(isAllowedOrigin('DELETE', 'null', allowed), false)
  assert.equal(isAllowedOrigin('PATCH', undefined, allowed), true)
})
