export type AccountStatus = 'ACTIVE' | 'LOCKED';

/** Tài khoản cùng hồ sơ và quyền, đủ cho đăng nhập và kiểm tra quyền. */
export interface Account {
  id: string;
  email: string;
  passwordHash: string;
  status: AccountStatus;
  emailVerifiedAt: Date | null;
  fullName: string;
  permissions: string[];
}

export const isLocked = (account: Account) => account.status === 'LOCKED';
