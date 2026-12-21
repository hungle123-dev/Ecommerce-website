import { HttpStatus, StandardSchemaValidationPipe } from '@nestjs/common';
import { z } from 'zod';
import { ApiException } from '../errors/api.exception.js';

z.config(z.locales.vi());

/**
 * Kiểm tra input theo schema Zod khai báo ở tham số, ví dụ `@Body({ schema })`.
 * Tham số không khai báo schema sẽ KHÔNG được kiểm tra.
 */
export const createValidationPipe = () =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      new ApiException(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_FAILED',
        'Dữ liệu gửi lên không hợp lệ',
        {
          errors: issues.map((issue) => ({
            field: (issue.path ?? [])
              .map((part) => String(typeof part === 'object' ? part.key : part))
              .join('.'),
            message: issue.message,
          })),
        },
      ),
  });
