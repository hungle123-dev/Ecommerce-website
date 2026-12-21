import type { AuthUser } from '../../../../../shared/auth/auth-user.js';

/**
 * Cổng vào: biết ai đang gọi và họ có đủ quyền không. SessionGuard gọi cổng này ở mọi request.
 * Cài đặt: application/service/authentication.service.ts.
 */
export interface AuthenticationQuery {
  /** Ném UseCaseError khi chưa đăng nhập, bị khóa hoặc thiếu quyền. */
  authenticate(
    token: string | undefined,
    requiredPermissions: string[],
  ): Promise<AuthUser>;
}

export const AUTHENTICATION_QUERY = Symbol('AuthenticationQuery');
