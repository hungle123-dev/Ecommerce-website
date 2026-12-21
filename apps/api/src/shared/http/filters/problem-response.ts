import { STATUS_CODES } from 'node:http';
import type { Response } from 'express';
import type { FieldError, Problem } from '../errors/problem.js';
import { getRequestId } from '../middleware/request-context.js';

interface ProblemInit {
  status: number;
  code: string;
  detail?: string;
  errors?: FieldError[];
  /** Với 429: số giây client cần chờ, gửi qua header Retry-After. */
  retryAfterSeconds?: number;
}

/** Viết phản hồi lỗi theo một dạng duy nhất. Bộ lọc lỗi của mọi module dùng chung hàm này. */
export function sendProblem(res: Response, init: ProblemInit): void {
  // Đã gửi một phần phản hồi thì không đổi được nữa, chỉ còn cách ngắt.
  if (res.headersSent) {
    res.destroy();
    return;
  }
  const problem: Problem = {
    type: 'about:blank',
    title: STATUS_CODES[init.status] ?? 'Error',
    status: init.status,
    code: init.code,
    detail: init.detail,
    requestId: getRequestId(),
    errors: init.errors,
  };
  if (init.retryAfterSeconds) {
    res.setHeader('Retry-After', init.retryAfterSeconds);
  }
  res.status(init.status).type('application/problem+json').json(problem);
}
