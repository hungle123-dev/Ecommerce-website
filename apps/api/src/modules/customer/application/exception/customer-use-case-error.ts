/**
 * Lỗi của tầng application: không phải luật nghiệp vụ mà là quyền, không tìm thấy, trùng.
 * `code` ổn định để web dựa vào; `detail` hiện ra ngoài nên không chứa thông tin nội bộ.
 * Bộ lọc ở infrastructure/exceptionhandler đổi ra mã HTTP.
 */
export class CustomerUseCaseError extends Error {
  constructor(
    readonly code: CustomerUseCaseErrorCode,
    readonly detail?: string,
  ) {
    super(detail ?? code);
    this.name = 'CustomerUseCaseError';
  }
}

export type CustomerUseCaseErrorCode =
  'ADDRESS_LIMIT_REACHED' | 'ADDRESS_NOT_FOUND';
