// Mã lỗi ổn định cho frontend, theo chương 08. Module nghiệp vụ có thể thêm mã riêng.
export const ERROR_CODES = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  SESSION_REQUIRED: 'SESSION_REQUIRED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  STALE_VERSION: 'STALE_VERSION',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  DEPENDENCY_UNAVAILABLE: 'DEPENDENCY_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const

const CODE_BY_STATUS: Record<number, string> = {
  400: ERROR_CODES.VALIDATION_FAILED,
  401: ERROR_CODES.SESSION_REQUIRED,
  403: ERROR_CODES.FORBIDDEN,
  404: ERROR_CODES.NOT_FOUND,
  405: 'METHOD_NOT_ALLOWED',
  409: ERROR_CODES.CONFLICT,
  412: ERROR_CODES.STALE_VERSION,
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  428: 'PRECONDITION_REQUIRED',
  429: ERROR_CODES.TOO_MANY_REQUESTS,
  503: ERROR_CODES.DEPENDENCY_UNAVAILABLE,
}

const DETAIL_BY_STATUS: Record<number, string> = {
  400: 'Dữ liệu gửi lên không hợp lệ.',
  401: 'Cần đăng nhập để thực hiện thao tác này.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy tài nguyên.',
  405: 'Phương thức không được hỗ trợ.',
  409: 'Yêu cầu xung đột với trạng thái hiện tại.',
  412: 'Dữ liệu đã thay đổi. Hãy tải lại bản mới.',
  413: 'Dữ liệu gửi lên quá lớn.',
  415: 'Định dạng dữ liệu không được hỗ trợ.',
  428: 'Thiếu phiên bản (If-Match) của dữ liệu cần sửa.',
  429: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
  503: 'Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.',
}
const GENERIC_CLIENT_DETAIL = 'Yêu cầu không hợp lệ.'
const GENERIC_SERVER_DETAIL = 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.'

/** Mã lỗi mặc định theo mã HTTP: dùng khi lỗi không đến từ ApiException */
export function defaultCodeFor(status: number): string {
  return CODE_BY_STATUS[status] ?? (status >= 500 ? ERROR_CODES.INTERNAL_ERROR : 'BAD_REQUEST')
}

export function defaultDetailFor(status: number): string {
  return DETAIL_BY_STATUS[status] ?? (status >= 500 ? GENERIC_SERVER_DETAIL : GENERIC_CLIENT_DETAIL)
}
