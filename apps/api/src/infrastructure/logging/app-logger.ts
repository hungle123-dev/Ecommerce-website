import { ConsoleLogger } from '@nestjs/common';
import { getRequestId } from '../../common/middleware/request-context.js';
import type { Env } from '../../config/env.validation.js';

/** Logger mặc định của Nest, thêm requestId vào mọi dòng log và che trường nhạy cảm. */
export class AppLogger extends ConsoleLogger {
  constructor(format: Env['LOG_FORMAT']) {
    super({
      json: format === 'json',
      flattenParams: true,
      redact: [
        'password',
        'token',
        'secret',
        'authorization',
        'cookie',
        'email',
        'phone',
      ],
    });
  }

  protected override getJsonLogObject(
    ...args: Parameters<ConsoleLogger['getJsonLogObject']>
  ) {
    return { ...super.getJsonLogObject(...args), requestId: getRequestId() };
  }

  protected override formatMessage(
    ...args: Parameters<ConsoleLogger['formatMessage']>
  ): string {
    const requestId = getRequestId();
    const line = super.formatMessage(...args);
    return requestId ? `${line.trimEnd()} [${requestId}]\n` : line;
  }
}
