/** API có phản hồi nhưng báo lỗi. */
export class ApiResponseError extends Error {
  constructor(readonly status: number) {
    super(`API trả về mã ${status}`);
    this.name = 'ApiResponseError';
  }
}

/** Không nhận được phản hồi: API tắt, sai địa chỉ hoặc quá thời gian chờ. */
export class ApiUnreachableError extends Error {
  constructor(cause: unknown) {
    super('Không kết nối được tới API', { cause });
    this.name = 'ApiUnreachableError';
  }
}
