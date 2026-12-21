/** Người đang đăng nhập, do SessionGuard gắn vào request. */
export interface AuthUser {
  id: string;
  email: string;
  emailVerified: boolean;
  permissions: string[];
}
