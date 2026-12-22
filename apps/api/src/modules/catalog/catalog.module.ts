import { Module } from '@nestjs/common'

import { DatabaseModule } from '../../infrastructure/database/database.module'
import { AuditModule } from '../audit/audit.module'
import { AdminCategoriesController } from './admin-categories.controller'
import { CatalogController } from './catalog.controller'
import { CatalogRepository } from './catalog.repository'
import { CatalogService } from './catalog.service'

@Module({
  imports: [DatabaseModule, AuditModule],
  controllers: [CatalogController, AdminCategoriesController],
  providers: [CatalogService, CatalogRepository],
  exports: [CatalogService],
})
export class CatalogModule {}
