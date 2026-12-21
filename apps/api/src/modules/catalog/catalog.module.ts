import { Module } from '@nestjs/common';
import { CATEGORY_REPOSITORY_PORT } from './application/port/driven/category-repository.port.js';
import { CATEGORY_QUERY } from './application/port/driving/category.query.js';
import { CategoryService } from './application/service/category.service.js';
import { CategoryPrismaAdapter } from './infrastructure/adapter/category-prisma.adapter.js';
import { CategoryController } from './infrastructure/restapi/category.controller.js';

@Module({
  controllers: [CategoryController],
  providers: [
    { provide: CATEGORY_REPOSITORY_PORT, useClass: CategoryPrismaAdapter },
    { provide: CATEGORY_QUERY, useClass: CategoryService },
  ],
})
export class CatalogModule {}
