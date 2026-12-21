import { Inject, Injectable, Logger } from '@nestjs/common';
import { UseCaseError } from '../../../../shared/errors/use-case-error.js';
import { isLocked } from '../../domain/model/account.js';
import { hashToken, issueAuthToken } from '../../domain/model/auth-token.js';
import { toSessionUser } from '../dto/auth.dto.js';
import type {
  LoginInput,
  RegisterInput,
  SessionUser,
} from '../dto/auth.dto.js';
import { ACCOUNT_REPOSITORY_PORT } from '../port/driven/account-repository.port.js';
import type { AccountRepositoryPort } from '../port/driven/account-repository.port.js';
import { PASSWORD_HASHER_PORT } from '../port/driven/password-hasher.port.js';
import type { PasswordHasherPort } from '../port/driven/password-hasher.port.js';
import { RATE_LIMIT_PORT } from '../port/driven/rate-limit.port.js';
import type { RateLimitPort } from '../port/driven/rate-limit.port.js';
import { SESSION_STORE_PORT } from '../port/driven/session-store.port.js';
import type { SessionStorePort } from '../port/driven/session-store.port.js';
import { VERIFICATION_MAIL_PORT } from '../port/driven/verification-mail.port.js';
import type { VerificationMailPort } from '../port/driven/verification-mail.port.js';
import type { AuthUseCase } from '../port/driving/auth.use-case.js';

const HOUR = 60 * 60;

@Injectable()
export class AuthService implements AuthUseCase {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(ACCOUNT_REPOSITORY_PORT)
    private readonly accounts: AccountRepositoryPort,
    @Inject(SESSION_STORE_PORT) private readonly sessions: SessionStorePort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwords: PasswordHasherPort,
    @Inject(RATE_LIMIT_PORT) private readonly limiter: RateLimitPort,
    @Inject(VERIFICATION_MAIL_PORT) private readonly mail: VerificationMailPort,
  ) {}

  /** Luôn trả kết quả giống nhau dù email đã tồn tại hay chưa, để không lộ ai đã đăng ký. */
  async register(input: RegisterInput, ip: string): Promise<void> {
    await this.limiter.hit({
      key: `register:ip:${ip}`,
      max: 10,
      windowSeconds: HOUR,
    });
    const passwordHash = await this.passwords.hash(input.password);
    if (await this.accounts.findByEmail(input.email)) return;

    const { token, record } = issueAuthToken('VERIFY_EMAIL');
    await this.accounts.register(
      { email: input.email, passwordHash, fullName: input.fullName },
      record,
    );
    await this.sendVerification(input.email, token);
  }

  async login(input: LoginInput, ip: string) {
    await this.limiter.hit({
      key: `login:ip:${ip}`,
      max: 30,
      windowSeconds: 15 * 60,
    });
    await this.limiter.hit({
      key: `login:email:${input.email}`,
      max: 10,
      windowSeconds: 15 * 60,
    });

    const account = await this.accounts.findByEmail(input.email);
    const valid = await this.passwords.verify(
      input.password,
      account?.passwordHash,
    );
    if (!account || !valid) {
      throw new UseCaseError(
        'unauthenticated',
        'INVALID_CREDENTIALS',
        'Email hoặc mật khẩu không đúng.',
      );
    }
    if (isLocked(account)) {
      throw new UseCaseError(
        'forbidden',
        'ACCOUNT_LOCKED',
        'Tài khoản đang bị khóa. Vui lòng liên hệ cửa hàng.',
      );
    }
    return {
      token: await this.sessions.create(account.id),
      user: toSessionUser(account),
    };
  }

  async logout(token: string | undefined): Promise<void> {
    if (token) await this.sessions.destroy(token);
  }

  async me(accountId: string): Promise<SessionUser> {
    const account = await this.accounts.findById(accountId);
    if (!account) throw new UseCaseError('unauthenticated', 'SESSION_REQUIRED');
    return toSessionUser(account);
  }

  async verifyEmail(token: string): Promise<void> {
    const verified = await this.accounts.verifyEmail(
      hashToken(token),
      new Date(),
    );
    if (!verified) {
      throw new UseCaseError(
        'invalid',
        'INVALID_TOKEN',
        'Liên kết không đúng, đã dùng hoặc đã hết hạn.',
      );
    }
  }

  /** Luôn trả kết quả giống nhau. Chỉ gửi mail khi email có thật và chưa xác minh. */
  async resendVerification(email: string, ip: string): Promise<void> {
    await this.limiter.hit({
      key: `resend:ip:${ip}`,
      max: 20,
      windowSeconds: HOUR,
    });
    await this.limiter.hit({
      key: `resend:email:${email}`,
      max: 3,
      windowSeconds: HOUR,
    });

    const account = await this.accounts.findByEmail(email);
    if (!account || account.emailVerifiedAt) return;
    const { token, record } = issueAuthToken('VERIFY_EMAIL');
    await this.accounts.issueToken(account.id, record);
    await this.sendVerification(email, token);
  }

  /** Lỗi gửi mail không làm hỏng đăng ký, người dùng có thể xin gửi lại. */
  private async sendVerification(to: string, token: string): Promise<void> {
    try {
      await this.mail.send(to, token);
    } catch (error) {
      this.logger.error('Không gửi được email xác minh', error);
    }
  }
}
