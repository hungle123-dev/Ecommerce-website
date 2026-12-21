import type {
  Account,
  AccountStatus,
} from '../../../domain/model/account/account.js';
import type { NewAuthToken } from '../../../domain/model/account/auth-token.js';

export interface NewAccount {
  email: string;
  passwordHash: string;
  fullName: string;
}

export interface StatusChange {
  actorId: string;
  accountId: string;
  status: AccountStatus;
  reason: string;
}

/** Cổng ra: tài khoản và token xác minh. Cài đặt: infrastructure/adapter/account-prisma.adapter.ts. */
export interface AccountRepositoryPort {
  findByEmail(email: string): Promise<Account | null>;
  findById(id: string): Promise<Account | null>;
  /** Tạo tài khoản cùng hồ sơ và token xác minh trong một giao dịch. */
  register(account: NewAccount, token: NewAuthToken): Promise<void>;
  /** Phát token mới và vô hiệu các token cùng loại chưa dùng của tài khoản. */
  issueToken(accountId: string, token: NewAuthToken): Promise<void>;
  /**
   * Đánh dấu token đã dùng và xác minh email trong một giao dịch. Chỉ một yêu cầu thắng khi hai
   * yêu cầu dùng cùng token. Trả false khi token sai, đã dùng hoặc hết hạn.
   */
  verifyEmail(tokenHash: string, now: Date): Promise<boolean>;
  /** Đổi trạng thái và ghi nhật ký cùng giao dịch. Trả false khi không có tài khoản. */
  changeStatus(change: StatusChange): Promise<boolean>;
}

export const ACCOUNT_REPOSITORY_PORT = Symbol('AccountRepositoryPort');
