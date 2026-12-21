/**
 * Lỗi của tầng application: không phải luật nghiệp vụ mà là quyền, không tìm thấy, trùng.
 * `code` ổn định để web dựa vào; `detail` hiện ra ngoài nên không chứa thông tin nội bộ.
 * Bộ lọc ở infrastructure/exceptionhandler đổi ra mã HTTP.
 */
export class IdentityUseCaseError extends Error {
  constructor(
    readonly code: IdentityUseCaseErrorCode,
    readonly detail?: string,
  ) {
    super(detail ?? code);
    this.name = 'IdentityUseCaseError';
  }
}

export type IdentityUseCaseErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'SESSION_REQUIRED'
  | 'ACCOUNT_LOCKED'
  | 'FORBIDDEN'
  | 'INVALID_TOKEN'
  | 'CANNOT_LOCK_SELF'
  | 'ACCOUNT_NOT_FOUND';
