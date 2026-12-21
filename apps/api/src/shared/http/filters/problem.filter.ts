import { Catch, HttpException, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { ApiException } from '../errors/api.exception.js';
import { sendProblem } from './problem-response.js';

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

/**
 * Chốt cuối cho mọi lỗi chưa có bộ lọc riêng của module. Chỉ ApiException được đưa nội dung
 * riêng ra ngoài, lỗi khác chỉ ghi vào log.
 */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const status = statusOf(exception);
    const known = exception instanceof ApiException ? exception : undefined;
    const code =
      known?.code ??
      DEFAULT_CODES[status] ??
      (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED');

    if (status >= 500) {
      this.logger.error(code, known?.cause ?? exception);
    }

    sendProblem(host.switchToHttp().getResponse<Response>(), {
      status,
      code,
      detail: known?.detail,
      errors: known?.errors,
      retryAfterSeconds: known?.retryAfterSeconds,
    });
  }
}
