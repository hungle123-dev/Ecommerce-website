import { Injectable } from '@nestjs/common'

import { Prisma } from '../../generated/prisma/client'
import { PrismaService } from '../../infrastructure/database/prisma.service'

const accountSummary = {
  id: true,
  email: true,
  emailVerifiedAt: true,
  status: true,
  role: { select: { code: true, permissions: { select: { permissionCode: true } } } },
} as const

export type AccountSummary = Prisma.AccountGetPayload<{ select: typeof accountSummary }>

@Injectable()
export class IdentityRepository {
  constructor(private readonly db: PrismaService) {}

  findCredentials(email: string) {
    return this.db.account.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, status: true, emailVerifiedAt: true },
    })
  }

  findSummary(accountId: string): Promise<AccountSummary | null> {
    return this.db.account.findUnique({ where: { id: accountId }, select: accountSummary })
  }

  /** Tạo tài khoản chờ xác minh. Email đã có thì trả null, không ném lỗi (UC001) */
  async createAccount(email: string, passwordHash: string): Promise<{ id: string } | null> {
    try {
      return await this.db.account.create({ data: { email, passwordHash }, select: { id: true } })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return null
      }
      throw error
    }
  }

  async createToken(
    accountId: string,
    purpose: 'VERIFY_EMAIL' | 'RESET_PASSWORD',
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.db.authToken.create({ data: { accountId, purpose, tokenHash, expiresAt } })
  }

  /**
   * Dùng token xác minh đúng một lần: UPDATE có điều kiện, hai request song song chỉ một
   * request thấy dòng trả về. Đánh dấu email đã xác minh trong cùng transaction.
   */
  consumeVerifyToken(tokenHash: string): Promise<boolean> {
    return this.db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ account_id: string }>>`
        UPDATE auth_tokens SET used_at = now()
        WHERE token_hash = ${tokenHash} AND purpose = 'VERIFY_EMAIL'
          AND used_at IS NULL AND expires_at > now()
        RETURNING account_id`
      if (rows.length === 0) return false
      await tx.account.updateMany({
        where: { id: rows[0].account_id, emailVerifiedAt: null },
        data: { emailVerifiedAt: new Date() },
      })
      return true
    })
  }

  /** Đổi trạng thái, trả false nếu không có tài khoản */
  async setStatus(accountId: string, status: 'ACTIVE' | 'LOCKED'): Promise<boolean> {
    const { count } = await this.db.account.updateMany({
      where: { id: accountId },
      data: { status },
    })
    return count > 0
  }
}
