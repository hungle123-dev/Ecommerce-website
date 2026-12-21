import { Inject, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC } from '../../../../shared/http/decorators/public.decorator.js';
import { REQUIRED_PERMISSIONS } from '../../../../shared/http/decorators/require-permission.decorator.js';
import type { AuthenticatedRequest } from '../../../../shared/http/decorators/current-user.decorator.js';
import { AUTHENTICATION_QUERY } from '../../application/port/driving/authentication.query.js';
import type { AuthenticationQuery } from '../../application/port/driving/authentication.query.js';
import { SESSION_COOKIE } from './session-cookie.js';

/** Bảo vệ mọi route theo mặc định. Route công khai đánh dấu `@Public()`. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(AUTHENTICATION_QUERY)
    private readonly authentication: AuthenticationQuery,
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
    const required =
      this.reflector.getAllAndOverride<string[]>(
        REQUIRED_PERMISSIONS,
        targets,
      ) ?? [];
    request.user = await this.authentication.authenticate(token, required);
    return true;
  }
}
