import { STATUS_CODES } from 'node:http'

import { HttpException } from '@nestjs/common'

import { ApiException, type FieldError } from './api-exception'
import { defaultCodeFor, defaultDetailFor, ERROR_CODES } from './error-codes'

export interface Problem {
  type: string
  title: string
  status: number
  detail: string
  instance: string
  code: string
  requestId: string
  errors?: FieldError[]
}

function problemType(code: string): string {
  return 'urn:strideshop:problem:' + code.toLowerCase().replaceAll('_', '-')
}

// Lỗi của Express/body-parser (JSON hỏng, body quá lớn) có status 4xx và không phải HttpException
function clientStatusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const status = (error as { status?: unknown; statusCode?: unknown }).status
  const fallback = (error as { statusCode?: unknown }).statusCode
  const value = typeof status === 'number' ? status : fallback
  return typeof value === 'number' && value >= 400 && value < 500 ? value : undefined
}

/**
 * Chuyển mọi loại lỗi thành Problem. Chỉ dùng nội dung do ApiException chủ động đặt,
 * còn lại dùng thông điệp mặc định để không lộ chi tiết nội bộ.
 */
export function buildProblem(exception: unknown, instance: string, requestId: string): Problem {
  let status = 500
  let code: string = ERROR_CODES.INTERNAL_ERROR
  let detail = defaultDetailFor(500)
  let errors: FieldError[] | undefined

  if (exception instanceof ApiException) {
    status = exception.getStatus()
    code = exception.code
    detail = exception.detail
    errors = exception.errors
  } else if (exception instanceof HttpException) {
    status = exception.getStatus()
    code = defaultCodeFor(status)
    detail = defaultDetailFor(status)
  } else {
    const clientStatus = clientStatusOf(exception)
    if (clientStatus) {
      status = clientStatus
      code = defaultCodeFor(status)
      detail = defaultDetailFor(status)
    }
  }

  return {
    type: problemType(code),
    title: STATUS_CODES[status] ?? 'Error',
    status,
    detail,
    instance,
    code,
    requestId,
    ...(errors?.length ? { errors } : {}),
  }
}
