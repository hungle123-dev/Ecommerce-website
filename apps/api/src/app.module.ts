import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.validation.js';
import { DatabaseModule } from './shared/persistence/database.module.js';
import { CatalogModule } from './modules/catalog/index.js';
import { MailModule } from './shared/mail/mail.module.js';
import { RedisModule } from './shared/redis/redis.module.js';
import { IdentityModule } from './modules/identity/index.js';
import { CustomerModule } from './modules/customer/index.js';
import { AuditModule } from './shared/audit/audit.module.js';
import { ProblemFilter } from './shared/http/filters/problem.filter.js';
import { HealthModule } from './health/health.module.js';

@Module({
  // Chốt cuối cho lỗi chưa có bộ lọc riêng của module
  providers: [{ provide: APP_FILTER, useClass: ProblemFilter }],
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    DatabaseModule,
    RedisModule,
    MailModule,
    AuditModule,
    HealthModule,
    CatalogModule,
    IdentityModule,
    CustomerModule,
  ],
})
export class AppModule {}
