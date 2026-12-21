import { STATUS_CODES } from 'node:http';
import { Catch, HttpException, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { getRequestId } from '../middleware/request-context.js';
import { ApiException } from '../errors/api.exception.js';
import type { Problem } from '../errors/problem.js';
import { HTTP_STATUS_OF_KIND, UseCaseError } from '../errors/use-case-error.js';

const DEFAULT_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'SESSION_REQUIRED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  429: 'TOO_MANY_REQUESTS',
  503: 'DEPENDENCY_UNAVAILABLE',
};

function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  if (exception instanceof UseCaseError) {
    return HTTP_STATUS_OF_KIND[exception.kind];
  }
  // Lỗi 4xx của bộ đọc body Express, ví dụ body quá lớn.
  if (exception instanceof Error && 'statusCode' in exception) {
    const { statusCode } = exception;
    if (
      typeof statusCode === 'number' &&
      statusCode >= 400 &&
      statusCode < 500
    ) {
      return statusCode;
    }
  }
  return 500;
}

/** Đổi mọi lỗi sang một dạng. Chỉ ApiException và UseCaseError được đưa nội dung riêng ra ngoài. */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const status = statusOf(exception);
    const known =
      exception instanceof ApiException || exception instanceof UseCaseError
        ? exception
        : undefined;
    const code =
      known?.code ??
      DEFAULT_CODES[status] ??
      (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED');

    if (status >= 500) {
      this.logger.error(code, known?.cause ?? exception);
    }

    // Đã gửi một phần phản hồi thì không đổi được nữa, chỉ còn cách ngắt.
    if (res.headersSent) {
      res.destroy();
      return;
    }

    const problem: Problem = {
      type: 'about:blank',
      title: STATUS_CODES[status] ?? 'Error',
      status,
      code,
      detail: known?.detail,
      requestId: getRequestId(),
      errors: known instanceof ApiException ? known.errors : undefined,
    };
    if (known instanceof ApiException && known.retryAfterSeconds) {
      res.setHeader('Retry-After', known.retryAfterSeconds);
    }
    res.status(status).type('application/problem+json').json(problem);
  }
}
