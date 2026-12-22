import { createParamDecorator, type ExecutionContext } from '@nestjs/common'

import { ApiException } from '../errors/api-exception'
import type { HttpRequest } from './http-types'

/** Đọc phiên bản từ If-Match dạng "3" hoặc W/"3". Thiếu thì 428, sai dạng thì 400. */
export function parseIfMatch(header: string | string[] | undefined): number {
  const raw = Array.isArray(header) ? header[0] : header
  if (raw === undefined || raw.trim() === '') {
    throw new ApiException(
      428,
      'PRECONDITION_REQUIRED',
      'Thiếu If-Match. Tải lại bản mới nhất rồi gửi kèm phiên bản.',
    )
  }
  const match = /^(?:W\/)?"(\d{1,9})"$/.exec(raw.trim())
  if (!match) throw new ApiException(400, 'VALIDATION_FAILED', 'If-Match không hợp lệ.')
  return Number(match[1])
}

export const etagOf = (version: number) => '"' + version + '"'

/** Phiên bản client đã đọc, dùng cho kiểm tra ghi đè (BR-P10) */
export const IfMatchVersion = createParamDecorator((_: unknown, context: ExecutionContext) =>
  parseIfMatch(context.switchToHttp().getRequest<HttpRequest>().headers['if-match']),
)
