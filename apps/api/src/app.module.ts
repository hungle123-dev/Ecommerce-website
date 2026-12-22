import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'

import { OriginGuard } from './common/security/origin.guard'
import { HealthModule } from './infrastructure/health/health.module'
import { CatalogModule } from './modules/catalog/catalog.module'
import { CustomerModule } from './modules/customer/customer.module'
import { IdentityModule } from './modules/identity/identity.module'

@Module({
  imports: [HealthModule, CatalogModule, IdentityModule, CustomerModule],
  // Kiểm tra Origin trước, chặn CSRF trước khi đọc phiên
  providers: [{ provide: APP_GUARD, useClass: OriginGuard }],
})
export class AppModule {}
