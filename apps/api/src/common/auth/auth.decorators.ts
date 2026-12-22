import {
  applyDecorators,
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common'
import { ApiCookieAuth } from '@nestjs/swagger'

import { ApiProblemResponses } from '../errors/api-problem-response.decorator'
import type { Principal } from './principal'
import { SESSION_COOKIE } from './session-cookie'

export const AUTH_METADATA = 'strideshop:auth'
export interface AuthRequirement {
  permissions: string[]
}

/** Bắt buộc có phiên hợp lệ. Truyền mã quyền để đòi thêm quyền (thiếu một quyền là 403). */
export function Authenticated(...permissions: string[]) {
  return applyDecorators(
    SetMetadata(AUTH_METADATA, { permissions } satisfies AuthRequirement),
    ApiCookieAuth(SESSION_COOKIE),
    ApiProblemResponses(...(permissions.length > 0 ? [401, 403] : [401])),
  )
}

export interface RequestWithPrincipal {
  principal?: Principal
}

/** Lấy người gọi đã xác thực. Chỉ dùng trên handler có @Authenticated() */
export const CurrentPrincipal = createParamDecorator(
  (_: unknown, context: ExecutionContext): Principal => {
    const principal = context.switchToHttp().getRequest<RequestWithPrincipal>().principal
    if (!principal) throw new Error('CurrentPrincipal used without @Authenticated()')
    return principal
  },
)
