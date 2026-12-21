import { Catch, HttpStatus } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { sendProblem } from '../../../../shared/http/filters/problem-response.js';
import {
  CustomerUseCaseError,
  type CustomerUseCaseErrorCode,
} from '../../application/exception/customer-use-case-error.js';

const STATUS: Record<CustomerUseCaseErrorCode, number> = {
  ADDRESS_LIMIT_REACHED: HttpStatus.CONFLICT,
  ADDRESS_NOT_FOUND: HttpStatus.NOT_FOUND,
};

/** Đổi CustomerUseCaseError ra mã HTTP. */
@Catch(CustomerUseCaseError)
export class CustomerErrorFilter implements ExceptionFilter {
  catch(error: CustomerUseCaseError, host: ArgumentsHost): void {
    sendProblem(host.switchToHttp().getResponse<Response>(), {
      status: STATUS[error.code],
      code: error.code,
      detail: error.detail,
    });
  }
}
