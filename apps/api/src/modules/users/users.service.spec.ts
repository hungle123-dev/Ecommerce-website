import assert from 'node:assert/strict'
import { test } from 'node:test'

import { ApiException } from '../../common/errors/api-exception'
import type { UsersRepository } from './users.repository'
import { UsersService } from './users.service'

test('find returns the requested user', async () => {
  const user = { id: 'test', name: 'Test' }
  const service = new UsersService({
    find: () => Promise.resolve(user),
  } as unknown as UsersRepository)
  assert.equal(await service.find(user.id), user)
})
test('find maps a missing record to 404', async () => {
  const service = new UsersService({
    find: () => Promise.resolve(null),
  } as unknown as UsersRepository)
  await assert.rejects(
    () => service.find('missing'),
    (error) =>
      error instanceof ApiException && error.getStatus() === 404 && error.code === 'NOT_FOUND',
  )
})
