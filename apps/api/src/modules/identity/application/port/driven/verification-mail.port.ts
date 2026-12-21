/** Cổng ra: gửi email xác minh. Cài đặt: infrastructure/adapter/verification-mail.adapter.ts. */
export interface VerificationMailPort {
  /** Lỗi gửi mail được ném ra để bên gọi quyết định bỏ qua hay không. */
  send(to: string, token: string): Promise<void>;
}

export const VERIFICATION_MAIL_PORT = Symbol('VerificationMailPort');
