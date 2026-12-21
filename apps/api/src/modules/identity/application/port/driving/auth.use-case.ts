import type {
  LoginInput,
  RegisterInput,
  SessionUser,
} from '../../dto/auth.dto.js';

/** Cổng vào: đăng ký, đăng nhập, xác minh email. Cài đặt: application/service/auth.service.ts. */
export interface AuthUseCase {
  register(input: RegisterInput, ip: string): Promise<void>;
  login(
    input: LoginInput,
    ip: string,
  ): Promise<{ token: string; user: SessionUser }>;
  logout(token: string | undefined): Promise<void>;
  me(accountId: string): Promise<SessionUser>;
  verifyEmail(token: string): Promise<void>;
  resendVerification(email: string, ip: string): Promise<void>;
}

export const AUTH_USE_CASE = Symbol('AuthUseCase');
