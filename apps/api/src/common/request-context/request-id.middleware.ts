import { randomUUID } from 'node:crypto'

import type { HttpRequest, HttpResponse, NextFunction } from '../http/http-types'
import { runWithRequestContext } from './request-context'

export const REQUEST_ID_HEADER = 'X-Request-Id'
// Chỉ nhận ký tự an toàn và độ dài vừa phải để không thể chèn dòng giả vào log
const VALID_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/

/** Giữ ID hợp lệ do client gửi, ngược lại tạo UUID mới */
export function resolveRequestId(header: string | string[] | undefined): string {
  if (typeof header === 'string' && VALID_REQUEST_ID.test(header)) return header
  return randomUUID()
}

export function requestIdMiddleware(
  request: HttpRequest,
  response: HttpResponse,
  next: NextFunction,
): void {
  const requestId = resolveRequestId(request.headers[REQUEST_ID_HEADER.toLowerCase()])
  response.setHeader(REQUEST_ID_HEADER, requestId)
  runWithRequestContext({ requestId }, () => next())
}
