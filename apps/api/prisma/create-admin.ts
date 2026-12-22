import 'dotenv/config'

import { PrismaPg } from '@prisma/adapter-pg'
import { normalizeEmail } from '@repo/shared'

import { PrismaClient } from '../src/generated/prisma/client'
import { hashPassword, passwordPolicyError } from '../src/modules/identity/domain/password'
import { roleId } from './seeds/roles.seed'

// Tạo hoặc nâng quyền quản trị đầu tiên từ ADMIN_EMAIL, ADMIN_PASSWORD. Chạy lại an toàn:
// tài khoản đã có thì chỉ gán vai trò ADMIN và mở khóa, không đổi mật khẩu.
async function main() {
  const email = normalizeEmail(process.env.ADMIN_EMAIL ?? '')
  const password = process.env.ADMIN_PASSWORD ?? ''
  if (!email.includes('@')) throw new Error('Đặt ADMIN_EMAIL hợp lệ')
  const policy = passwordPolicyError(password)
  if (policy) throw new Error('ADMIN_PASSWORD: ' + policy)

  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  })
  try {
    const role = await db.role.findUnique({ where: { id: roleId('ADMIN') }, select: { id: true } })
    if (!role) throw new Error('Chưa có vai trò ADMIN. Chạy pnpm db:seed trước.')
    const existing = await db.account.findUnique({ where: { email }, select: { id: true } })
    if (existing) {
      await db.account.update({
        where: { id: existing.id },
        data: { roleId: role.id, status: 'ACTIVE' },
      })
      console.log('Đã gán vai trò ADMIN cho ' + email)
      return
    }
    await db.account.create({
      data: {
        email,
        passwordHash: await hashPassword(password),
        emailVerifiedAt: new Date(),
        roleId: role.id,
      },
    })
    console.log('Đã tạo quản trị ' + email)
  } finally {
    await db.$disconnect()
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
