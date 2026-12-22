/** Người gọi đã xác thực, gắn vào request bởi AuthGuard */
export interface Principal {
  accountId: string
  /** Bản băm token của phiên hiện tại, dùng để đăng xuất đúng phiên */
  sessionId: string
  emailVerified: boolean
  permissions: string[]
}

/** Cổng để common/auth hỏi module Identity mà không import module đó */
export interface SessionResolver {
  resolve(token: string): Promise<Principal | null>
}
export const SESSION_RESOLVER = Symbol('SESSION_RESOLVER')
