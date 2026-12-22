import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { Principal } from '../../common/auth/principal'
import type { ApiException } from '../../common/errors/api-exception'
import type { AuditService } from '../audit/audit.service'
import type { ProductRepository, ProductRow } from './product.repository'
import { ProductService } from './product.service'

const actor = { accountId: 'staff' } as Principal
const product = (status: ProductRow['status'], version = 3): ProductRow => ({
  id: 'p1',
  name: 'Velocity',
  description: '',
  gender: 'UNISEX',
  status,
  categoryId: null,
  version,
  colorways: [],
})

function serviceWith(row: ProductRow | null, writes: string[] = []) {
  const repo = {
    transaction: (work: (tx: unknown) => Promise<unknown>) => work({}),
    findProduct: () => Promise.resolve(row),
    categoryExists: () => Promise.resolve(true),
    updateProduct: () => {
      writes.push('update')
      return Promise.resolve(true)
    },
  } as unknown as ProductRepository
  const audit = { record: () => Promise.resolve() } as unknown as AuditService
  return new ProductService(repo, audit)
}
const rejectsWith = (promise: Promise<unknown>, status: number, code: string) =>
  assert.rejects(promise, (error: ApiException) => {
    assert.equal(error.getStatus(), status)
    assert.equal(error.code, code)
    return true
  })

test('update with an old version is 412 and writes nothing', async () => {
  const writes: string[] = []
  await rejectsWith(
    serviceWith(product('DRAFT', 3), writes).update('p1', 2, { name: 'x' }, actor),
    412,
    'STALE_VERSION',
  )
  assert.deepEqual(writes, [])
})

test('archived products cannot be edited', async () => {
  await rejectsWith(
    serviceWith(product('ARCHIVED')).update('p1', 3, { name: 'x' }, actor),
    409,
    'PRODUCT_ARCHIVED',
  )
})

test('only a published product can be unpublished, archiving twice is rejected', async () => {
  await rejectsWith(serviceWith(product('DRAFT')).unpublish('p1', 3, actor), 409, 'INVALID_STATUS')
  await rejectsWith(serviceWith(product('ARCHIVED')).archive('p1', 3, actor), 409, 'INVALID_STATUS')
})

test('missing product is 404', async () => {
  await rejectsWith(serviceWith(null).detail('p1'), 404, 'NOT_FOUND')
})
