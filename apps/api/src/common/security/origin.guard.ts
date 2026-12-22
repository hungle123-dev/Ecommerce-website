import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common'

import { env } from '../../config/env'
import { ApiException } from '../errors/api-exception'
import type { HttpRequest } from '../http/http-types'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** Origin của request thay đổi dữ liệu có thuộc danh sách cho phép không */
export function isAllowedOrigin(
  method: string,
  origin: string | undefined,
  allowed: readonly string[],
): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return true
  // Trình duyệt luôn gửi Origin với POST, PATCH, DELETE. Không có Origin là client ngoài trình
  // duyệt (server Next.js, test), không mang cookie của nạn nhân nên không phải CSRF.
  if (origin === undefined) return true
  return allowed.includes(origin)
}

/** Chặn CSRF bằng kiểm tra Origin, kết hợp cookie SameSite=Lax */
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<HttpRequest>()
    const origin = request.headers.origin
    if (
      isAllowedOrigin(request.method, Array.isArray(origin) ? origin[0] : origin, env.WEB_ORIGINS)
    ) {
      return true
    }
    throw new ApiException(403, 'ORIGIN_REJECTED', 'Nguồn gửi yêu cầu không được phép.')
  }
}
