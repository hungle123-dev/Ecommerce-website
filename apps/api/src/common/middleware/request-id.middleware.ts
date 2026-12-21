import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { requestContext } from './request-context.js';

export const REQUEST_ID_HEADER = 'X-Request-Id';

// Mã do bên gọi gửi lên chỉ được dùng khi đúng dạng này, tránh chèn nội dung lạ vào log.
const VALID_REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/;

const logger = new Logger('HTTP');

/** Gắn mã cho request và ghi một dòng log khi request kết thúc. */
export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const incoming = req.get(REQUEST_ID_HEADER);
  const requestId =
    incoming && VALID_REQUEST_ID.test(incoming) ? incoming : randomUUID();
  const context = { requestId };
  const startedAt = performance.now();

  res.setHeader(REQUEST_ID_HEADER, requestId);
  res.once('close', () => {
    requestContext.run(context, () => {
      logger.log(res.writableFinished ? 'request' : 'request bị ngắt', {
        method: req.method,
        // Bỏ query string vì có thể chứa token hoặc thông tin cá nhân.
        path: req.originalUrl.split('?')[0],
        status: res.statusCode,
        durationMs: Math.round(performance.now() - startedAt),
      });
    });
  });

  requestContext.run(context, next);
}
