import { HttpStatus } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { ApiException } from '../errors/api.exception.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
/** Cổng bên ngoài gọi thẳng, không có Origin của trình duyệt. Chúng tự xác thực bằng chữ ký. */
const SERVER_TO_SERVER_PREFIX = '/api/v1/webhooks/';

/**
 * Chặn CSRF cho request ghi: trình duyệt luôn gửi Origin, nên Origin lạ hoặc thiếu là bị từ chối.
 * Cookie phiên cũng đặt SameSite=Lax, đây là lớp thứ hai.
 */
export function originCheck(allowedOrigin: string) {
  const allowed = new URL(allowedOrigin).origin;
  return (req: Request, _res: Response, next: NextFunction) => {
    if (
      SAFE_METHODS.has(req.method) ||
      req.path.startsWith(SERVER_TO_SERVER_PREFIX) ||
      req.headers.origin === allowed
    ) {
      return next();
    }
    next(
      new ApiException(
        HttpStatus.FORBIDDEN,
        'ORIGIN_NOT_ALLOWED',
        'Yêu cầu không đến từ trang của cửa hàng.',
      ),
    );
  };
}
