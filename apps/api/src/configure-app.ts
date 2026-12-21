import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { Env } from './config/env.validation.js';
import { ProblemFilter } from './shared/filters/problem.filter.js';
import { originCheck } from './shared/middleware/origin-check.middleware.js';
import { requestIdMiddleware } from './shared/middleware/request-id.middleware.js';
import { createValidationPipe } from './shared/pipes/validation.pipe.js';

/** Cấu hình HTTP dùng chung cho main.ts và test, để test chạy đúng như thật. */
export function configureApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.setGlobalPrefix('api/v1');
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  app.use(requestIdMiddleware);
  app.use(cookieParser());
  app.use(originCheck(config.get('WEB_ORIGIN', { infer: true })));
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new ProblemFilter());
  app.enableShutdownHooks();
}
