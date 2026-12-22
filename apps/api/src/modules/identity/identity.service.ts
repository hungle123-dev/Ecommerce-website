import { Injectable } from '@nestjs/common'

import type { Principal, SessionResolver } from '../../common/auth/principal'
import { ApiException } from '../../common/errors/api-exception'
import { ERROR_CODES } from '../../common/errors/error-codes'
import { env } from '../../config/env'
import { VERIFY_TOKEN_TTL_MINUTES } from './domain/emails'
import { hashToken, newToken } from './domain/token'
import type { AccountDto } from './dto/account.dto'
import { type AccountSummary, IdentityRepository } from './identity.repository'
import { SessionRepository } from './session.repository'

export function toAccountDto(account: AccountSummary): AccountDto {
  return {
    id: account.id,
    email: account.email,
    emailVerified: account.emailVerifiedAt !== null,
    role: account.role?.code ?? null,
    permissions: account.role?.permissions.map((item) => item.permissionCode).sort() ?? [],
  }
}

@Injectable()
export class IdentityService implements SessionResolver {
  constructor(
    private readonly accounts: IdentityRepository,
    private readonly sessions: SessionRepository,
  ) {}

  get sessionTtlSeconds() {
    return env.SESSION_TTL_DAYS * 24 * 60 * 60
  }

  /**
   * Đọc phiên rồi đọc trạng thái và quyền mới nhất từ PostgreSQL ở mỗi request.
   * Tài khoản bị khóa hoặc đã xóa thì phiên bị hủy ngay (BR-I08).
   */
  async resolve(token: string): Promise<Principal | null> {
    const sessionId = hashToken(token)
    const session = await this.sessions.find(sessionId)
    if (!session) return null
    const account = await this.accounts.findSummary(session.accountId)
    if (!account || account.status !== 'ACTIVE') {
      await this.sessions.delete(sessionId, session.accountId)
      return null
    }
    const dto = toAccountDto(account)
    return {
      accountId: account.id,
      sessionId,
      emailVerified: dto.emailVerified,
      permissions: dto.permissions,
    }
  }

  /** Tạo phiên mới mỗi lần đăng nhập, không tái dùng định danh cũ */
  startSession(accountId: string) {
    return this.sessions.create(accountId, this.sessionTtlSeconds)
  }

  /** Đăng xuất phiên đang gửi cookie. Không có phiên vẫn coi là thành công. */
  async logout(token: string | undefined): Promise<void> {
    if (!token) return
    const sessionId = hashToken(token)
    const session = await this.sessions.find(sessionId)
    if (session) await this.sessions.delete(sessionId, session.accountId)
  }

  async me(accountId: string): Promise<AccountDto> {
    const account = await this.accounts.findSummary(accountId)
    if (!account) throw new ApiException(401, ERROR_CODES.SESSION_REQUIRED)
    return toAccountDto(account)
  }

  /** Email của tài khoản, cho module khác (hồ sơ khách) */
  async emailOf(accountId: string): Promise<string> {
    return (await this.me(accountId)).email
  }

  /** Tạo token xác minh mới, trả token gốc để đặt vào liên kết */
  async issueVerifyToken(accountId: string): Promise<string> {
    const { token, hash } = newToken()
    const expiresAt = new Date(Date.now() + VERIFY_TOKEN_TTL_MINUTES * 60_000)
    await this.accounts.createToken(accountId, 'VERIFY_EMAIL', hash, expiresAt)
    return token
  }

  async verifyEmail(token: string): Promise<void> {
    if (!(await this.accounts.consumeVerifyToken(hashToken(token)))) {
      throw new ApiException(
        400,
        'TOKEN_INVALID',
        'Liên kết xác minh không hợp lệ, đã dùng hoặc đã hết hạn. Hãy gửi lại email xác minh.',
      )
    }
  }

  /** UC011: khóa thu hồi mọi phiên. Không tự khóa chính mình để tránh mất quyền quản trị. */
  async lock(accountId: string, actor: Principal): Promise<void> {
    if (accountId === actor.accountId) {
      throw new ApiException(409, 'CANNOT_LOCK_SELF', 'Không thể tự khóa tài khoản của mình.')
    }
    if (!(await this.accounts.setStatus(accountId, 'LOCKED'))) {
      throw new ApiException(404, ERROR_CODES.NOT_FOUND)
    }
    await this.sessions.deleteAllFor(accountId)
  }

  /** Mở khóa không hồi sinh phiên cũ, vì phiên đã bị xóa lúc khóa */
  async unlock(accountId: string): Promise<void> {
    if (!(await this.accounts.setStatus(accountId, 'ACTIVE'))) {
      throw new ApiException(404, ERROR_CODES.NOT_FOUND)
    }
  }
}
