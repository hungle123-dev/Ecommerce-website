import type { NestExpressApplication } from '@nestjs/platform-express';
import { ProblemFilter } from './common/filters/problem.filter.js';
import { requestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { createValidationPipe } from './common/pipes/validation.pipe.js';

/** Cấu hình HTTP dùng chung cho main.ts và test, để test chạy đúng như thật. */
export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.setGlobalPrefix('api/v1');
  app.use(requestIdMiddleware);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ProblemFilter());
  app.enableShutdownHooks();
}
