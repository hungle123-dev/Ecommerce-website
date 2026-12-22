import { Injectable } from '@nestjs/common'

import { ApiException } from '../../../common/errors/api-exception'
import { RateLimiter } from '../../../infrastructure/redis/rate-limiter'
import { dummyPasswordHash, verifyPassword } from '../domain/password'
import type { AccountDto } from '../dto/account.dto'
import { IdentityRepository } from '../identity.repository'
import { IdentityService } from '../identity.service'

export interface LoginResult {
  token: string
  account: AccountDto
}

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly accounts: IdentityRepository,
    private readonly identity: IdentityService,
    private readonly limiter: RateLimiter,
  ) {}

  /** UC002: thông tin đúng tạo phiên mới. Tài khoản khóa bị từ chối. */
  async execute(email: string, password: string, ip: string): Promise<LoginResult> {
    await this.limiter.enforce('login:ip:' + ip, 30, 15 * 60)
    await this.limiter.enforce('login:email:' + email, 10, 15 * 60)
    const account = await this.accounts.findCredentials(email)
    // Vẫn băm khi không có tài khoản để thời gian trả lời không lộ email nào tồn tại
    const valid = await verifyPassword(
      password,
      account?.passwordHash ?? (await dummyPasswordHash()),
    )
    if (!account?.passwordHash || !valid) {
      throw new ApiException(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng.')
    }
    // Chỉ báo khóa khi đã chứng minh đúng mật khẩu
    if (account.status !== 'ACTIVE') {
      throw new ApiException(403, 'ACCOUNT_LOCKED', 'Tài khoản đang bị khóa.')
    }
    const session = await this.identity.startSession(account.id)
    return { token: session.token, account: await this.identity.me(account.id) }
  }
}
