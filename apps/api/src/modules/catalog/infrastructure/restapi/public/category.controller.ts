import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { Public } from '../../../../../shared/http/decorators/public.decorator.js';
import { categoryTreeSchema } from '../../../application/dto/category-tree.dto.js';
import type { CategoryTree } from '../../../application/dto/category-tree.dto.js';
import { PUBLIC_CATEGORY_QUERY } from '../../../application/port/driving/category/category.query.js';
import type { PublicCategoryQuery } from '../../../application/port/driving/category/category.query.js';

@Controller('categories')
export class CategoryController {
  constructor(
    @Inject(PUBLIC_CATEGORY_QUERY)
    private readonly categories: PublicCategoryQuery,
  ) {}

  @Public()
  @Get('tree')
  @ApiOkResponse({ standardSchema: categoryTreeSchema })
  getTree(): Promise<CategoryTree> {
    return this.categories.getTree();
  }
}
