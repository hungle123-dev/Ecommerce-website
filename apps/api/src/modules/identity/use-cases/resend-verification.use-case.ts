import { Injectable } from '@nestjs/common'

import { ApiException } from '../../../common/errors/api-exception'
import { env } from '../../../config/env'
import { MailService } from '../../../infrastructure/mail/mail.service'
import { RateLimiter } from '../../../infrastructure/redis/rate-limiter'
import { verifyEmailContent } from '../domain/emails'
import { IdentityService } from '../identity.service'

@Injectable()
export class ResendVerificationUseCase {
  constructor(
    private readonly identity: IdentityService,
    private readonly mail: MailService,
    private readonly limiter: RateLimiter,
  ) {}

  async execute(accountId: string): Promise<void> {
    const account = await this.identity.me(accountId)
    if (account.emailVerified) {
      throw new ApiException(409, 'EMAIL_ALREADY_VERIFIED', 'Email đã được xác minh.')
    }
    await this.limiter.enforce('verify-resend:account:' + accountId, 3, 60 * 60)
    const token = await this.identity.issueVerifyToken(accountId)
    const link = env.WEB_URL + '/verify-email?token=' + encodeURIComponent(token)
    await this.mail.send({ to: account.email, ...verifyEmailContent(link) })
  }
}
