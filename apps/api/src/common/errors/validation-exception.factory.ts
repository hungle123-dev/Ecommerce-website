import type { ValidationError } from '@nestjs/common'

import { ApiException, type FieldError } from './api-exception'
import { ERROR_CODES } from './error-codes'

/** Làm phẳng cây ValidationError thành danh sách { field, message } theo đường dẫn trường */
export function flattenValidationErrors(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property
    const own = Object.values(error.constraints ?? {}).map((message) => ({ field, message }))
    return [...own, ...flattenValidationErrors(error.children ?? [], field)]
  })
}

/** Dùng làm `exceptionFactory` của ValidationPipe */
export function validationExceptionFactory(errors: ValidationError[]): ApiException {
  return new ApiException(400, ERROR_CODES.VALIDATION_FAILED, undefined, {
    errors: flattenValidationErrors(errors),
  })
}
