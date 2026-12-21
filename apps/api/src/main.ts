import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.validation.js';
import { configureApp } from './configure-app.js';
import { AppLogger } from './shared/logging/app-logger.js';
import { setupApiDocs } from './shared/http/openapi.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  bufferLogs: true,
});
const config = app.get<ConfigService<Env, true>>(ConfigService);

app.useLogger(new AppLogger(config.get('LOG_FORMAT', { infer: true })));
configureApp(app);
if (config.get('API_DOCS', { infer: true })) setupApiDocs(app);

await app.listen(config.get('PORT', { infer: true }));
