import 'reflect-metadata'

import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

import { AppModule } from './app.module'
import { ProblemDetailsFilter } from './common/errors/problem-details.filter'
import { validationExceptionFactory } from './common/errors/validation-exception.factory'
import { requestLoggingMiddleware } from './common/logging/request-logging.middleware'
import { requestIdMiddleware } from './common/request-context/request-id.middleware'

export async function createApp() {
  const app = await NestFactory.create(AppModule)
  app.setGlobalPrefix('api/v1')
  // Request ID phải đứng trước mọi thứ để cả lỗi và 404 đều có header
  app.use(requestIdMiddleware, requestLoggingMiddleware)
  app.useGlobalFilters(new ProblemDetailsFilter())
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: validationExceptionFactory,
    }),
  )
  const spec = new DocumentBuilder().setTitle('StrideShop API').setVersion('1.0').build()
  const document = SwaggerModule.createDocument(app, spec)
  return { app, document }
}
