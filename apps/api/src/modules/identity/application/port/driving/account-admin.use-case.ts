/** Cổng vào: nhân viên khóa, mở khóa tài khoản. Cài đặt: application/service/account-admin.service.ts. */
export interface AccountAdminUseCase {
  lock(actorId: string, accountId: string, reason: string): Promise<void>;
  unlock(actorId: string, accountId: string, reason: string): Promise<void>;
}

export const ACCOUNT_ADMIN_USE_CASE = Symbol('AccountAdminUseCase');
