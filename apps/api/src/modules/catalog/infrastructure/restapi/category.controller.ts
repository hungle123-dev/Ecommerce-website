import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { Public } from '../../../../shared/decorators/public.decorator.js';
import { categoryTreeSchema } from '../../application/dto/category-tree.dto.js';
import type { CategoryTree } from '../../application/dto/category-tree.dto.js';
import { CATEGORY_QUERY } from '../../application/port/driving/category.query.js';
import type { CategoryQuery } from '../../application/port/driving/category.query.js';

@Controller('categories')
export class CategoryController {
  constructor(
    @Inject(CATEGORY_QUERY) private readonly categories: CategoryQuery,
  ) {}

  @Public()
  @Get('tree')
  @ApiOkResponse({ standardSchema: categoryTreeSchema })
  getTree(): Promise<CategoryTree> {
    return this.categories.getTree();
  }
}
