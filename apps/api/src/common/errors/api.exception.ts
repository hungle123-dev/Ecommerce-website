import { HttpException, type HttpStatus } from '@nestjs/common';
import type { FieldError } from './problem.js';

interface ApiExceptionOptions {
  errors?: FieldError[];
  cause?: unknown;
}

/** Lỗi có chủ đích trả cho người gọi. `detail` hiện ra ngoài nên không chứa thông tin nội bộ. */
export class ApiException extends HttpException {
  readonly errors?: FieldError[];

  constructor(
    status: HttpStatus,
    readonly code: string,
    readonly detail?: string,
    options: ApiExceptionOptions = {},
  ) {
    super(detail ?? code, status, { cause: options.cause });
    this.errors = options.errors;
  }
}
