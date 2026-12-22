import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NotFoundException } from '@nestjs/common'
import { UsersService } from './users.service'
import { UsersRepository } from './users.repository'

test('find returns the requested user', async () => {
  const user = { id: 'test', name: 'Test' }
  const service = new UsersService({ find: async () => user } as unknown as UsersRepository)
  assert.equal(await service.find(user.id), user)
})
test('find maps a missing record to 404', async () => {
  const service = new UsersService({ find: async () => null } as unknown as UsersRepository)
  await assert.rejects(() => service.find('missing'), NotFoundException)
})
