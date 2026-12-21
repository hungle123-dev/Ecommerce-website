import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../../../config/env.validation.js';
import { MailService } from '../../../../shared/mail/mail.service.js';
import type { VerificationMailPort } from '../../application/port/driven/verification-mail.port.js';

@Injectable()
export class VerificationMailAdapter implements VerificationMailPort {
  private readonly webOrigin: string;

  constructor(
    private readonly mail: MailService,
    config: ConfigService<Env, true>,
  ) {
    this.webOrigin = config.get('WEB_ORIGIN', { infer: true });
  }

  send(to: string, token: string): Promise<void> {
    const link = `${this.webOrigin}/verify-email?token=${token}`;
    return this.mail.send({
      to,
      subject: 'Xác minh email StrideShop',
      text: `Chào bạn,\n\nMở liên kết sau để xác minh email (có hiệu lực 24 giờ):\n${link}\n\nNếu bạn không đăng ký, hãy bỏ qua email này.`,
    });
  }
}
