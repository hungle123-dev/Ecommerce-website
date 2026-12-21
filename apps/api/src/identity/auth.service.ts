import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.validation.js';
import { ApiException } from '../shared/errors/api.exception.js';
import { PrismaService } from '../database/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { RateLimiter } from '../redis/rate-limiter.service.js';
import { AccountRepository } from './account.repository.js';
import type { AccountWithAccess } from './account.repository.js';
import { AuthTokenService } from './auth-token.service.js';
import type { LoginInput, RegisterInput, SessionUser } from './dto/auth.dto.js';
import { PasswordService } from './password.service.js';
import { SessionService } from './session.service.js';

const HOUR = 60 * 60;

export function toSessionUser(account: AccountWithAccess): SessionUser {
  return {
    id: account.id,
    email: account.emailNormalized,
    emailVerified: account.emailVerifiedAt !== null,
    fullName: account.profile?.fullName ?? '',
    permissions:
      account.role?.permissions.map((item) => item.permissionCode) ?? [],
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly webOrigin: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: AccountRepository,
    private readonly passwords: PasswordService,
    private readonly sessions: SessionService,
    private readonly tokens: AuthTokenService,
    private readonly limiter: RateLimiter,
    private readonly mail: MailService,
    config: ConfigService<Env, true>,
  ) {
    this.webOrigin = config.get('WEB_ORIGIN', { infer: true });
  }

  /** Luôn trả kết quả giống nhau dù email đã tồn tại hay chưa, để không lộ ai đã đăng ký. */
  async register(input: RegisterInput, ip: string): Promise<void> {
    await this.limiter.hit({
      key: `register:ip:${ip}`,
      max: 10,
      windowSeconds: HOUR,
    });
    const passwordHash = await this.passwords.hash(input.password);
    if (await this.accounts.findByEmail(input.email)) return;

    const verifyToken = await this.prisma.$transaction(async (tx) => {
      const { id } = await tx.account.create({
        data: {
          emailNormalized: input.email,
          passwordHash,
          profile: { create: { fullName: input.fullName } },
        },
        select: { id: true },
      });
      return this.tokens.issue(tx, id, 'VERIFY_EMAIL');
    });
    await this.sendVerification(input.email, verifyToken);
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
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Email hoặc mật khẩu không đúng.',
      );
    }
    if (account.status === 'LOCKED') {
      throw new ApiException(
        HttpStatus.FORBIDDEN,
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

  async verifyEmail(token: string): Promise<void> {
    const accountId = await this.prisma.$transaction(async (tx) => {
      const id = await this.tokens.consume(tx, token, 'VERIFY_EMAIL');
      if (id) {
        await tx.account.update({
          where: { id },
          data: { emailVerifiedAt: new Date() },
        });
      }
      return id;
    });
    if (!accountId) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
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
    const token = await this.prisma.$transaction((tx) =>
      this.tokens.issue(tx, account.id, 'VERIFY_EMAIL'),
    );
    await this.sendVerification(email, token);
  }

  /** Lỗi gửi mail không làm hỏng đăng ký, người dùng có thể xin gửi lại. */
  private async sendVerification(to: string, token: string): Promise<void> {
    const link = `${this.webOrigin}/verify-email?token=${token}`;
    try {
      await this.mail.send({
        to,
        subject: 'Xác minh email StrideShop',
        text: `Chào bạn,\n\nMở liên kết sau để xác minh email (có hiệu lực 24 giờ):\n${link}\n\nNếu bạn không đăng ký, hãy bỏ qua email này.`,
      });
    } catch (error) {
      this.logger.error('Không gửi được email xác minh', error);
    }
  }
}
