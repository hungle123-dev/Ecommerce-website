import { Module } from '@nestjs/common'

import { DatabaseModule } from '../../infrastructure/database/database.module'
import { AuditModule } from '../audit/audit.module'
import { AdminCategoriesController } from './admin-categories.controller'
import { AdminProductsController } from './admin-products.controller'
import { CatalogController } from './catalog.controller'
import { CatalogRepository } from './catalog.repository'
import { CatalogService } from './catalog.service'
import { ProductRepository } from './product.repository'
import { ProductService } from './product.service'

@Module({
  imports: [DatabaseModule, AuditModule],
  controllers: [CatalogController, AdminCategoriesController, AdminProductsController],
  providers: [CatalogService, CatalogRepository, ProductService, ProductRepository],
  exports: [CatalogService, ProductService],
})
export class CatalogModule {}
