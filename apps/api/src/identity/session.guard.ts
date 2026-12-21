import { HttpStatus, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC } from '../shared/decorators/public.decorator.js';
import { REQUIRED_PERMISSIONS } from '../shared/decorators/require-permission.decorator.js';
import type { AuthenticatedRequest } from '../shared/decorators/current-user.decorator.js';
import { ApiException } from '../shared/errors/api.exception.js';
import { AccountRepository } from './account.repository.js';
import { SESSION_COOKIE, SessionService } from './session.service.js';
import { toSessionUser } from './auth.service.js';

/**
 * Bảo vệ mọi route theo mặc định. Quyền và trạng thái khóa được đọc từ PostgreSQL ở mỗi request,
 * nên đổi quyền hay khóa tài khoản có hiệu lực ngay.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionService,
    private readonly accounts: AccountRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = (request.cookies as Record<string, string> | undefined)?.[
      SESSION_COOKIE
    ];
    const accountId = token ? await this.sessions.find(token) : null;
    const account = accountId ? await this.accounts.findById(accountId) : null;
    if (!account || account.status === 'LOCKED') {
      throw new ApiException(HttpStatus.UNAUTHORIZED, 'SESSION_REQUIRED');
    }

    const user = toSessionUser(account);
    const required =
      this.reflector.getAllAndOverride<string[]>(
        REQUIRED_PERMISSIONS,
        targets,
      ) ?? [];
    if (!required.every((code) => user.permissions.includes(code))) {
      throw new ApiException(HttpStatus.FORBIDDEN, 'FORBIDDEN');
    }

    request.user = {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      permissions: user.permissions,
    };
    return true;
  }
}
