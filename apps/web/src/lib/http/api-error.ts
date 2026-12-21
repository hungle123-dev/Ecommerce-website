/** API có phản hồi nhưng báo lỗi. Message chỉ dùng cho log ở server. */
export class ApiResponseError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
    readonly requestId?: string | null,
  ) {
    super(`API trả ${status} ${code ?? ''} [${requestId ?? 'không có mã'}]`);
    this.name = 'ApiResponseError';
  }
}

/** API trả 2xx nhưng nội dung không phải JSON, ví dụ trang lỗi của proxy. */
export class ApiInvalidBodyError extends Error {
  constructor(cause: unknown) {
    super('API trả dữ liệu không hợp lệ', { cause });
    this.name = 'ApiInvalidBodyError';
  }
}

/** Không nhận được phản hồi: API tắt, sai địa chỉ hoặc quá thời gian chờ. */
export class ApiUnreachableError extends Error {
  constructor(cause: unknown) {
    super('Không kết nối được tới API', { cause });
    this.name = 'ApiUnreachableError';
  }
}
