import type { INestApplication } from '@nestjs/common';

/** Cấu hình HTTP dùng chung cho main.ts và test, để test chạy đúng như thật. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
}
