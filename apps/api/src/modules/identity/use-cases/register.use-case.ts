import { Injectable } from '@nestjs/common'

import { ApiException } from '../../../common/errors/api-exception'
import { ERROR_CODES } from '../../../common/errors/error-codes'
import { describeError, log } from '../../../common/logging/logger'
import { env } from '../../../config/env'
import { MailService } from '../../../infrastructure/mail/mail.service'
import { RateLimiter } from '../../../infrastructure/redis/rate-limiter'
import { accountExistsContent, verifyEmailContent } from '../domain/emails'
import { hashPassword, passwordPolicyError } from '../domain/password'
import { IdentityRepository } from '../identity.repository'
import { IdentityService } from '../identity.service'

/**
 * UC001: phản hồi giống hệt dù email mới hay đã có, để không dò được email nào đã đăng ký.
 * Gửi lặp không tạo bản thứ hai, chỉ gửi lại mail phù hợp.
 */
@Injectable()
export class RegisterUseCase {
  constructor(
    private readonly accounts: IdentityRepository,
    private readonly identity: IdentityService,
    private readonly mail: MailService,
    private readonly limiter: RateLimiter,
  ) {}

  async execute(email: string, password: string, ip: string): Promise<void> {
    await this.limiter.enforce('register:ip:' + ip, 10, 60 * 60)
    const policy = passwordPolicyError(password)
    if (policy) {
      throw new ApiException(400, ERROR_CODES.VALIDATION_FAILED, undefined, {
        errors: [{ field: 'password', message: policy }],
      })
    }
    const created = await this.accounts.createAccount(email, await hashPassword(password))
    const accountId = created?.id ?? (await this.accounts.findCredentials(email))?.id
    if (!accountId) return
    const existing = created ? null : await this.accounts.findSummary(accountId)
    try {
      if (existing?.emailVerifiedAt) {
        await this.mail.send({ to: email, ...accountExistsContent(env.WEB_URL + '/login') })
        return
      }
      const token = await this.identity.issueVerifyToken(accountId)
      const link = env.WEB_URL + '/verify-email?token=' + encodeURIComponent(token)
      await this.mail.send({ to: email, ...verifyEmailContent(link) })
    } catch (error) {
      // Tài khoản đã tạo. Lỗi gửi mail không làm hỏng đăng ký, người dùng gửi lại được.
      log('error', 'verify_mail_failed', { error: describeError(error) })
    }
  }
}
