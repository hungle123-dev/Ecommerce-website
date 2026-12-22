import type { HttpRequest, HttpResponse, NextFunction } from '../http/http-types'
import { pathOf } from '../http/http-types'
import { currentRequestId } from '../request-context/request-context'
import { log } from './logger'

/** Ghi một dòng log cấu trúc cho mỗi request khi phản hồi xong */
export function requestLoggingMiddleware(
  request: HttpRequest,
  response: HttpResponse,
  next: NextFunction,
): void {
  const startedAt = process.hrtime.bigint()
  const requestId = currentRequestId()
  response.on('finish', () => {
    const status = response.statusCode
    log(status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info', 'http_request', {
      requestId,
      method: request.method,
      path: pathOf(request),
      status,
      durationMs: Number(process.hrtime.bigint() - startedAt) / 1e6,
    })
  })
  next()
}
