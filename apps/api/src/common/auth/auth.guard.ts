import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { ApiException } from '../errors/api-exception'
import { ERROR_CODES } from '../errors/error-codes'
import type { HttpRequest } from '../http/http-types'
import { AUTH_METADATA, type AuthRequirement, type RequestWithPrincipal } from './auth.decorators'
import { SESSION_RESOLVER, type SessionResolver } from './principal'
import { readCookie, SESSION_COOKIE } from './session-cookie'

/**
 * Guard toàn cục. Route không có @Authenticated() đi qua mà không chạm Redis.
 * Route có thì đọc phiên, trạng thái và quyền mới nhất ở mỗi request.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(SESSION_RESOLVER) private readonly sessions: SessionResolver,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requirement = this.reflector.getAllAndOverride<AuthRequirement | undefined>(
      AUTH_METADATA,
      [context.getHandler(), context.getClass()],
    )
    if (!requirement) return true
    const request = context.switchToHttp().getRequest<HttpRequest & RequestWithPrincipal>()
    const token = readCookie(request.headers.cookie, SESSION_COOKIE)
    const principal = token ? await this.sessions.resolve(token) : null
    if (!principal) throw new ApiException(401, ERROR_CODES.SESSION_REQUIRED)
    if (!requirement.permissions.every((code) => principal.permissions.includes(code))) {
      throw new ApiException(403, ERROR_CODES.FORBIDDEN)
    }
    request.principal = principal
    return true
  }
}
