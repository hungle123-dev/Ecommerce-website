import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { Principal } from '../../common/auth/principal'
import type { ApiException } from '../../common/errors/api-exception'
import { hashToken } from './domain/token'
import type { AccountSummary, IdentityRepository } from './identity.repository'
import { IdentityService } from './identity.service'
import type { SessionRepository, StoredSession } from './session.repository'

const account = (status: 'ACTIVE' | 'LOCKED'): AccountSummary => ({
  id: 'acc-1',
  email: 'an@example.com',
  emailVerifiedAt: null,
  status,
  role: { code: 'CATALOG', permissions: [{ permissionCode: 'catalog.write' }] },
})

function setup(summary: AccountSummary | null) {
  const deleted: string[] = []
  const sessions = new Map<string, StoredSession>([
    [hashToken('good'), { accountId: 'acc-1', createdAt: '' }],
  ])
  const sessionRepo = {
    find: (hash: string) => Promise.resolve(sessions.get(hash) ?? null),
    delete: (hash: string) => {
      deleted.push(hash)
      return Promise.resolve()
    },
    deleteAllFor: () => Promise.resolve(1),
  } as unknown as SessionRepository
  const accounts = {
    findSummary: () => Promise.resolve(summary),
    setStatus: () => Promise.resolve(summary !== null),
  } as unknown as IdentityRepository
  return { service: new IdentityService(accounts, sessionRepo), deleted }
}

test('resolve returns the principal with permissions read from the database', async () => {
  const { service } = setup(account('ACTIVE'))
  const principal = await service.resolve('good')
  assert.deepEqual(principal, {
    accountId: 'acc-1',
    sessionId: hashToken('good'),
    emailVerified: false,
    permissions: ['catalog.write'],
  })
  assert.equal(await service.resolve('unknown'), null)
})

test('resolve drops the session of a locked or deleted account', async () => {
  for (const summary of [account('LOCKED'), null]) {
    const { service, deleted } = setup(summary)
    assert.equal(await service.resolve('good'), null)
    assert.deepEqual(deleted, [hashToken('good')])
  }
})

test('an admin cannot lock their own account, unknown accounts are 404', async () => {
  const actor = { accountId: 'acc-1' } as Principal
  await assert.rejects(
    setup(account('ACTIVE')).service.lock('acc-1', actor),
    (error: ApiException) => {
      assert.equal(error.code, 'CANNOT_LOCK_SELF')
      return true
    },
  )
  await assert.rejects(setup(null).service.lock('acc-2', actor), (error: ApiException) => {
    assert.equal(error.getStatus(), 404)
    return true
  })
})
