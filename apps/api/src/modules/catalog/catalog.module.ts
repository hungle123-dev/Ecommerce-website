import { Module } from '@nestjs/common';
import { CATEGORY_READ_PORT } from './application/port/driven/category/category-read.port.js';
import { PUBLIC_CATEGORY_QUERY } from './application/port/driving/category/category.query.js';
import { PublicCategoryService } from './application/service/category/category.service.js';
import { CategoryReadPrismaAdapter } from './infrastructure/adapter/category/category-read.prisma.adapter.js';
import { CategoryController } from './infrastructure/restapi/public/category.controller.js';

@Module({
  controllers: [CategoryController],
  providers: [
    { provide: CATEGORY_READ_PORT, useClass: CategoryReadPrismaAdapter },
    { provide: PUBLIC_CATEGORY_QUERY, useClass: PublicCategoryService },
  ],
})
export class CatalogModule {}
