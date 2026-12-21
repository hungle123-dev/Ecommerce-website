import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { problemSchema } from './common/errors/problem.js';

export function createOpenApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('StrideShop API')
    .setVersion('1')
    .addServer('/api/v1')
    .addGlobalResponse({
      status: 'default',
      description: 'Lỗi theo Problem Details',
      standardSchema: problemSchema,
    })
    .build();
  return SwaggerModule.createDocument(app, config, {
    ignoreGlobalPrefix: true,
  });
}

/** Trang tài liệu ở /api/v1/docs, bản JSON ở /api/v1/docs-json. */
export function setupApiDocs(app: INestApplication): void {
  SwaggerModule.setup('api/v1/docs', app, () => createOpenApiDocument(app));
}
