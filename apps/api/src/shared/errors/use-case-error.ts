export type UseCaseErrorKind =
  'invalid' | 'unauthenticated' | 'forbidden' | 'not_found' | 'conflict';

/** Mã HTTP của từng loại lỗi. Chỉ tầng HTTP đọc bảng này. */
export const HTTP_STATUS_OF_KIND: Record<UseCaseErrorKind, number> = {
  invalid: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
};

/**
 * Lỗi nghiệp vụ do tầng application ném ra, không biết gì về HTTP.
 * `detail` hiện ra ngoài nên không chứa thông tin nội bộ.
 */
export class UseCaseError extends Error {
  constructor(
    readonly kind: UseCaseErrorKind,
    readonly code: string,
    readonly detail?: string,
  ) {
    super(detail ?? code);
    this.name = 'UseCaseError';
  }
}
