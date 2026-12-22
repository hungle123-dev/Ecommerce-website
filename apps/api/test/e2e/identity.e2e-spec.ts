import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, beforeEach, test } from 'node:test'

import { roleId } from '../../prisma/seeds/roles.seed'
import { PrismaService } from '../../src/infrastructure/database/prisma.service'
import { type MailMessage, setMailSink } from '../../src/infrastructure/mail/mail.service'
import { RedisService } from '../../src/infrastructure/redis/redis.service'
import { startServer, type TestServer } from './support'

let server: TestServer
let db: PrismaService
const mails: MailMessage[] = []
const created: string[] = []
const PASSWORD = 'mat-khau-du-dai'

before(async () => {
  server = await startServer()
  db = server.app.get(PrismaService)
  setMailSink((message) => mails.push(message))
})
// Mỗi test tạo vài tài khoản từ cùng IP: xóa bộ đếm rate limit để test độc lập nhau
beforeEach(async () => {
  const redis = server.app.get(RedisService)
  const keys = await redis.keys('rl:*')
  if (keys.length > 0) await redis.del(...keys)
})
after(async () => {
  setMailSink()
  await db.account.deleteMany({ where: { email: { in: created } } })
  await server.close()
})

const api = (path: string, init: RequestInit = {}) =>
  fetch(server.url + '/api/v1' + path, {
    ...init,
    headers: { 'content-type': 'application/json', ...init.headers },
  })
const json = (body: unknown) => JSON.stringify(body)
const cookieOf = (response: Response) => (response.headers.get('set-cookie') ?? '').split(';')[0]
const tokenFrom = (mail: MailMessage) => {
  const match = /token=([^\s]+)/.exec(mail.text)
  assert.ok(match, 'mail has a verify link')
  return decodeURIComponent(match[1])
}
const newEmail = () => {
  const email = 'e2e-' + randomUUID() + '@example.com'
  created.push(email)
  return email
}

async function registerAndLogin(email = newEmail()) {
  const registered = await api('/auth/register', {
    method: 'POST',
    body: json({ email, password: PASSWORD }),
  })
  assert.equal(registered.status, 202)
  const login = await api('/auth/login', {
    method: 'POST',
    body: json({ email, password: PASSWORD }),
  })
  assert.equal(login.status, 200)
  const cookie = cookieOf(login)
  assert.match(cookie, /^strideshop_session=.+/)
  return { email, cookie }
}

const address = {
  fullName: 'Nguyễn Văn An',
  phone: '0901234567',
  provinceCode: '79',
  wardCode: '26734',
  streetLine: '12 Nguyễn Huệ',
}

test('register is idempotent, normalizes email and verify token works once', async () => {
  const email = newEmail()
  const before = mails.length
  for (const value of [email, '  ' + email.toUpperCase() + ' ']) {
    const response = await api('/auth/register', {
      method: 'POST',
      body: json({ email: value, password: PASSWORD }),
    })
    assert.equal(response.status, 202)
  }
  assert.equal(await db.account.count({ where: { email } }), 1)
  const sent = mails.slice(before).filter((mail) => mail.to === email)
  assert.equal(sent.length, 2)
  const token = tokenFrom(sent[0])
  assert.equal(
    (await api('/auth/verify-email', { method: 'POST', body: json({ token }) })).status,
    204,
  )
  const reused = await api('/auth/verify-email', { method: 'POST', body: json({ token }) })
  assert.equal(reused.status, 400)
  assert.equal(((await reused.json()) as { code: string }).code, 'TOKEN_INVALID')
  const account = await db.account.findUniqueOrThrow({ where: { email } })
  assert.ok(account.emailVerifiedAt)
  assert.match(account.passwordHash ?? '', /^scrypt\$/)
})

test('register rejects weak passwords and privileged fields', async () => {
  const weak = await api('/auth/register', {
    method: 'POST',
    body: json({ email: newEmail(), password: 'short' }),
  })
  assert.equal(weak.status, 400)
  const role = await api('/auth/register', {
    method: 'POST',
    body: json({ email: newEmail(), password: PASSWORD, roleId: roleId('ADMIN') }),
  })
  assert.equal(role.status, 400)
})

test('login sets an HttpOnly SameSite cookie and wrong password is 401', async () => {
  const email = newEmail()
  await api('/auth/register', { method: 'POST', body: json({ email, password: PASSWORD }) })
  const wrong = await api('/auth/login', {
    method: 'POST',
    body: json({ email, password: 'sai-mat-khau-roi' }),
  })
  assert.equal(wrong.status, 401)
  assert.equal(((await wrong.json()) as { code: string }).code, 'INVALID_CREDENTIALS')
  const unknown = await api('/auth/login', {
    method: 'POST',
    body: json({ email: 'khong-co-' + randomUUID() + '@example.com', password: PASSWORD }),
  })
  assert.equal(unknown.status, 401)
  const login = await api('/auth/login', {
    method: 'POST',
    body: json({ email, password: PASSWORD }),
  })
  const header = login.headers.get('set-cookie') ?? ''
  assert.match(header, /HttpOnly/)
  assert.match(header, /SameSite=Lax/)
  assert.match(header, /Path=\//)
  const me = await api('/auth/me', { headers: { cookie: cookieOf(login) } })
  assert.equal(me.status, 200)
  const body = (await me.json()) as { email: string; emailVerified: boolean; role: null }
  assert.equal(body.email, email)
  assert.equal(body.emailVerified, false)
  assert.equal(body.role, null)
})

test('each login creates a new session and logout revokes only the current one', async () => {
  const { email, cookie: first } = await registerAndLogin()
  const second = cookieOf(
    await api('/auth/login', { method: 'POST', body: json({ email, password: PASSWORD }) }),
  )
  assert.notEqual(first, second)
  const logout = await api('/auth/logout', { method: 'POST', headers: { cookie: first } })
  assert.equal(logout.status, 204)
  assert.match(logout.headers.get('set-cookie') ?? '', /Max-Age=0/)
  assert.equal((await api('/auth/me', { headers: { cookie: first } })).status, 401)
  assert.equal((await api('/auth/me', { headers: { cookie: second } })).status, 200)
})

test('protected routes without a session are 401 SESSION_REQUIRED', async () => {
  for (const path of ['/auth/me', '/me', '/me/addresses']) {
    const response = await api(path)
    assert.equal(response.status, 401)
    assert.equal(((await response.json()) as { code: string }).code, 'SESSION_REQUIRED')
  }
  const forged = await api('/me', { headers: { cookie: 'strideshop_session=forged-token' } })
  assert.equal(forged.status, 401)
})

test('B cannot read or change the addresses of A', async () => {
  const a = await registerAndLogin()
  const b = await registerAndLogin()
  const createdAddress = await api('/me/addresses', {
    method: 'POST',
    headers: { cookie: a.cookie },
    body: json(address),
  })
  assert.equal(createdAddress.status, 201)
  const { id } = (await createdAddress.json()) as { id: string }
  const listB = (await (await api('/me/addresses', { headers: { cookie: b.cookie } })).json()) as {
    items: unknown[]
  }
  assert.deepEqual(listB.items, [])
  const patch = await api('/me/addresses/' + id, {
    method: 'PATCH',
    headers: { cookie: b.cookie },
    body: json({ streetLine: 'Đường của B' }),
  })
  assert.equal(patch.status, 404)
  const remove = await api('/me/addresses/' + id, {
    method: 'DELETE',
    headers: { cookie: b.cookie },
  })
  assert.equal(remove.status, 404)
  const profileB = (await (await api('/me', { headers: { cookie: b.cookie } })).json()) as {
    email: string
  }
  assert.equal(profileB.email, b.email)
  const stillA = await db.address.findUniqueOrThrow({ where: { id } })
  assert.equal(stillA.streetLine, address.streetLine)
})

test('profile update persists and validates phone', async () => {
  const { cookie } = await registerAndLogin()
  const bad = await api('/me', {
    method: 'PATCH',
    headers: { cookie },
    body: json({ phone: '123' }),
  })
  assert.equal(bad.status, 400)
  const ok = await api('/me', {
    method: 'PATCH',
    headers: { cookie },
    body: json({ fullName: '  Trần Thị Bình ', phone: '0912345678' }),
  })
  assert.equal(ok.status, 200)
  const profile = (await (await api('/me', { headers: { cookie } })).json()) as {
    fullName: string
    phone: string
  }
  assert.equal(profile.fullName, 'Trần Thị Bình')
  assert.equal(profile.phone, '0912345678')
})

test('first address is default, the 11th is rejected, one default always remains', async () => {
  const { cookie } = await registerAndLogin()
  const ids: string[] = []
  for (let index = 0; index < 10; index++) {
    const response = await api('/me/addresses', {
      method: 'POST',
      headers: { cookie },
      body: json({ ...address, streetLine: 'Số ' + index }),
    })
    assert.equal(response.status, 201)
    const body = (await response.json()) as { id: string; isDefault: boolean }
    assert.equal(body.isDefault, index === 0)
    ids.push(body.id)
  }
  const eleventh = await api('/me/addresses', {
    method: 'POST',
    headers: { cookie },
    body: json(address),
  })
  assert.equal(eleventh.status, 409)
  assert.equal(((await eleventh.json()) as { code: string }).code, 'ADDRESS_LIMIT_REACHED')

  // Hai yêu cầu đặt mặc định đồng thời vẫn chỉ còn một mặc định
  await Promise.all(
    [ids[3], ids[7]].map((id) =>
      api('/me/addresses/' + id, {
        method: 'PATCH',
        headers: { cookie },
        body: json({ isDefault: true }),
      }),
    ),
  )
  const list = async () =>
    (
      (await (await api('/me/addresses', { headers: { cookie } })).json()) as {
        items: Array<{ id: string; isDefault: boolean }>
      }
    ).items
  const defaults = (await list()).filter((item) => item.isDefault)
  assert.equal(defaults.length, 1)

  const removed = await api('/me/addresses/' + defaults[0].id, {
    method: 'DELETE',
    headers: { cookie },
  })
  assert.equal(removed.status, 204)
  const after = await list()
  assert.equal(after.length, 9)
  assert.equal(after.filter((item) => item.isDefault).length, 1)
})

test('locking an account revokes its sessions, unlocking does not revive them', async () => {
  const admin = await registerAndLogin()
  await db.account.update({ where: { email: admin.email }, data: { roleId: roleId('ADMIN') } })
  const customer = await registerAndLogin()
  const { id } = await db.account.findUniqueOrThrow({ where: { email: customer.email } })

  const denied = await api('/admin/accounts/' + id + '/lock', {
    method: 'POST',
    headers: { cookie: customer.cookie },
  })
  assert.equal(denied.status, 403)
  assert.equal((await api('/auth/me', { headers: { cookie: customer.cookie } })).status, 200)

  const lock = await api('/admin/accounts/' + id + '/lock', {
    method: 'POST',
    headers: { cookie: admin.cookie },
  })
  assert.equal(lock.status, 204)
  assert.equal((await api('/auth/me', { headers: { cookie: customer.cookie } })).status, 401)
  const relogin = await api('/auth/login', {
    method: 'POST',
    body: json({ email: customer.email, password: PASSWORD }),
  })
  assert.equal(relogin.status, 403)
  assert.equal(((await relogin.json()) as { code: string }).code, 'ACCOUNT_LOCKED')

  const unlock = await api('/admin/accounts/' + id + '/unlock', {
    method: 'POST',
    headers: { cookie: admin.cookie },
  })
  assert.equal(unlock.status, 204)
  assert.equal((await api('/auth/me', { headers: { cookie: customer.cookie } })).status, 401)
})

test('state-changing requests from a foreign Origin are rejected', async () => {
  const response = await api('/auth/login', {
    method: 'POST',
    headers: { origin: 'https://evil.example' },
    body: json({ email: newEmail(), password: PASSWORD }),
  })
  assert.equal(response.status, 403)
  assert.equal(((await response.json()) as { code: string }).code, 'ORIGIN_REJECTED')
  const allowed = await api('/auth/logout', {
    method: 'POST',
    headers: { origin: 'http://127.0.0.1:3100' },
  })
  assert.equal(allowed.status, 204)
})

test('login is rate limited per email with Retry-After', async () => {
  const email = newEmail()
  let last: Response | undefined
  for (let attempt = 0; attempt < 11; attempt++) {
    last = await api('/auth/login', {
      method: 'POST',
      body: json({ email, password: 'sai-mat-khau-x' }),
    })
  }
  assert.equal(last?.status, 429)
  assert.equal(((await last?.json()) as { code: string }).code, 'TOO_MANY_REQUESTS')
  assert.match(last?.headers.get('retry-after') ?? '', /^\d+$/)
})
