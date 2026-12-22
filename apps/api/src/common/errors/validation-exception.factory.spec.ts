import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { ValidationError } from '@nestjs/common'

import { flattenValidationErrors, validationExceptionFactory } from './validation-exception.factory'

const errors: ValidationError[] = [
  { property: 'email', constraints: { isEmail: 'email must be an email' } },
  {
    property: 'address',
    children: [{ property: 'city', constraints: { isString: 'city must be a string' } }],
  },
]

test('flattens nested validation errors to dotted field paths', () => {
  assert.deepEqual(flattenValidationErrors(errors), [
    { field: 'email', message: 'email must be an email' },
    { field: 'address.city', message: 'city must be a string' },
  ])
})
test('factory builds a 400 VALIDATION_FAILED with field errors', () => {
  const error = validationExceptionFactory(errors)
  assert.equal(error.getStatus(), 400)
  assert.equal(error.code, 'VALIDATION_FAILED')
  assert.equal(error.errors?.length, 2)
})
