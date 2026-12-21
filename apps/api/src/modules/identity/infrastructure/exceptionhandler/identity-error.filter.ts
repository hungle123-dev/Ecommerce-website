import { Catch, HttpStatus } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { sendProblem } from '../../../../shared/http/filters/problem-response.js';
import {
  IdentityUseCaseError,
  type IdentityUseCaseErrorCode,
} from '../../application/exception/identity-use-case-error.js';

const STATUS: Record<IdentityUseCaseErrorCode, number> = {
  INVALID_CREDENTIALS: HttpStatus.UNAUTHORIZED,
  SESSION_REQUIRED: HttpStatus.UNAUTHORIZED,
  ACCOUNT_LOCKED: HttpStatus.FORBIDDEN,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  INVALID_TOKEN: HttpStatus.BAD_REQUEST,
  CANNOT_LOCK_SELF: HttpStatus.CONFLICT,
  ACCOUNT_NOT_FOUND: HttpStatus.NOT_FOUND,
};

/** Đổi IdentityUseCaseError ra mã HTTP. */
@Catch(IdentityUseCaseError)
export class IdentityErrorFilter implements ExceptionFilter {
  catch(error: IdentityUseCaseError, host: ArgumentsHost): void {
    sendProblem(host.switchToHttp().getResponse<Response>(), {
      status: STATUS[error.code],
      code: error.code,
      detail: error.detail,
    });
  }
}
