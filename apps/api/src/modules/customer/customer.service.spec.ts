import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { ApiException } from '../../common/errors/api-exception'
import type { IdentityService } from '../identity/identity.service'
import type { CustomerRepository } from './customer.repository'
import { CustomerService } from './customer.service'
import type { CreateAddressDto } from './dto/address.dto'

const identity = { emailOf: () => Promise.resolve('an@example.com') } as unknown as IdentityService
const serviceWith = (repo: Partial<Record<keyof CustomerRepository, unknown>>) =>
  new CustomerService(repo as unknown as CustomerRepository, identity)
const rejectsWith = (promise: Promise<unknown>, status: number, code: string) =>
  assert.rejects(promise, (error: ApiException) => {
    assert.equal(error.getStatus(), status)
    assert.equal(error.code, code)
    return true
  })

test('profile without a stored row returns nulls with the account email', async () => {
  const service = serviceWith({ findProfile: () => Promise.resolve(null) })
  assert.deepEqual(await service.profile('acc'), {
    email: 'an@example.com',
    fullName: null,
    phone: null,
  })
})

test('address limit and foreign addresses map to stable error codes', async () => {
  const service = serviceWith({
    createAddress: () => Promise.resolve(null),
    updateAddress: () => Promise.resolve(null),
    deleteAddress: () => Promise.resolve(false),
  })
  await rejectsWith(service.addAddress('acc', {} as CreateAddressDto), 409, 'ADDRESS_LIMIT_REACHED')
  await rejectsWith(service.updateAddress('acc', 'id', {}), 404, 'NOT_FOUND')
  await rejectsWith(service.deleteAddress('acc', 'id'), 404, 'NOT_FOUND')
})
