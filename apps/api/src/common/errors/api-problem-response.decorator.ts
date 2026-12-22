import { applyDecorators } from '@nestjs/common'
import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger'

import { ProblemDto } from './problem.dto'

const DESCRIPTIONS: Record<number, string> = {
  400: 'Dữ liệu không hợp lệ (VALIDATION_FAILED)',
  401: 'Cần đăng nhập (SESSION_REQUIRED)',
  403: 'Không đủ quyền (FORBIDDEN)',
  404: 'Không tìm thấy (NOT_FOUND)',
  409: 'Xung đột dữ liệu (CONFLICT hoặc mã nghiệp vụ)',
  412: 'Phiên bản đã cũ (STALE_VERSION)',
  428: 'Thiếu If-Match (PRECONDITION_REQUIRED)',
  429: 'Quá nhiều yêu cầu (TOO_MANY_REQUESTS)',
  500: 'Lỗi hệ thống (INTERNAL_ERROR)',
  503: 'Dịch vụ phụ thuộc không khả dụng (DEPENDENCY_UNAVAILABLE)',
}

/** Khai báo các response lỗi `application/problem+json` của một endpoint */
export function ApiProblemResponses(...statuses: number[]) {
  return applyDecorators(
    ApiExtraModels(ProblemDto),
    ...statuses.map((status) =>
      ApiResponse({
        status,
        description: DESCRIPTIONS[status] ?? 'Lỗi',
        content: { 'application/problem+json': { schema: { $ref: getSchemaPath(ProblemDto) } } },
      }),
    ),
  )
}
