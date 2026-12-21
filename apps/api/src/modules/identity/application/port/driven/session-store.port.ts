/** Cổng ra: phiên đăng nhập. Cài đặt: infrastructure/adapter/session-redis.adapter.ts. */
export interface SessionStorePort {
  /** Mỗi lần đăng nhập là một phiên mới, trả token để đặt vào cookie. */
  create(accountId: string): Promise<string>;
  /** Trả ID tài khoản của phiên, hoặc null nếu token sai, hết hạn hay đã bị thu hồi. */
  find(token: string): Promise<string | null>;
  destroy(token: string): Promise<void>;
  /** Thu hồi mọi phiên của một tài khoản. */
  destroyAll(accountId: string): Promise<void>;
}

export const SESSION_STORE_PORT = Symbol('SessionStorePort');
