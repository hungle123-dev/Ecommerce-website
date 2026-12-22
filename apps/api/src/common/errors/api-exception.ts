import { HttpException } from '@nestjs/common'

import { defaultDetailFor } from './error-codes'

export interface FieldError {
  field: string
  message: string
}

export interface ApiExceptionOptions {
  /** Lỗi theo từng trường, chỉ dùng cho lỗi kiểm tra input */
  errors?: FieldError[]
  /** Nguyên nhân gốc, chỉ ghi vào log, không bao giờ trả cho client */
  cause?: unknown
  /** Header gửi kèm, ví dụ Retry-After cho 429 */
  headers?: Record<string, string>
}

/**
 * Lỗi nghiệp vụ có `code` ổn định cho frontend.
 * Service ném lỗi này thay vì HttpException của Nest.
 */
export class ApiException extends HttpException {
  readonly code: string
  readonly detail: string
  readonly errors?: FieldError[]
  readonly headers?: Record<string, string>

  constructor(status: number, code: string, detail?: string, options: ApiExceptionOptions = {}) {
    const message = detail ?? defaultDetailFor(status)
    super({ code, detail: message }, status, { cause: options.cause })
    this.code = code
    this.detail = message
    this.errors = options.errors
    this.headers = options.headers
  }
}
