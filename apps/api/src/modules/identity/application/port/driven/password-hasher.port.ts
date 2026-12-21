/** Cổng ra: băm và kiểm tra mật khẩu. Cài đặt: infrastructure/adapter/password-argon2.adapter.ts. */
export interface PasswordHasherPort {
  hash(password: string): Promise<string>;
  /** Luôn tốn thời gian như nhau, kể cả khi không có tài khoản, để không lộ email nào tồn tại. */
  verify(password: string, storedHash?: string): Promise<boolean>;
}

export const PASSWORD_HASHER_PORT = Symbol('PasswordHasherPort');
