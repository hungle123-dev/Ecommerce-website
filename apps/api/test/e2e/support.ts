import { randomUUID } from 'node:crypto'

import type { INestApplication } from '@nestjs/common'

import { createApp } from '../../src/bootstrap'
import { setLogSink } from '../../src/common/logging/logger'
import { PrismaService } from '../../src/infrastructure/database/prisma.service'
import { hashPassword } from '../../src/modules/identity/domain/password'

export interface TestServer {
  app: INestApplication
  url: string
  logs: Array<Record<string, unknown>>
  close: () => Promise<void>
}

/** Dựng app thật trên cổng ngẫu nhiên, gom log vào mảng thay vì in ra stdout */
export async function startServer(): Promise<TestServer> {
  const logs: Array<Record<string, unknown>> = []
  setLogSink((line) => logs.push(JSON.parse(line) as Record<string, unknown>))
  const { app } = await createApp()
  await app.listen(0, '127.0.0.1')
  const url = (await app.getUrl()).replace('[::1]', '127.0.0.1')
  return {
    app,
    url,
    logs,
    close: async () => {
      await app.close()
      setLogSink()
    },
  }
}

/** Tạo tài khoản đã xác minh với vai trò cho sẵn (hoặc khách) rồi đăng nhập, trả cookie phiên */
export async function sessionFor(
  server: TestServer,
  roleCode: string | null,
): Promise<{ cookie: string; accountId: string; email: string }> {
  const db = server.app.get(PrismaService)
  const email = 'e2e-' + randomUUID() + '@example.com'
  const password = 'mat-khau-du-dai'
  const role = roleCode
    ? await db.role.findUniqueOrThrow({ where: { code: roleCode }, select: { id: true } })
    : null
  const account = await db.account.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      emailVerifiedAt: new Date(),
      roleId: role?.id ?? null,
    },
    select: { id: true },
  })
  const response = await fetch(server.url + '/api/v1/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (response.status !== 200) throw new Error('login failed: ' + response.status)
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0]
  return { cookie, accountId: account.id, email }
}
