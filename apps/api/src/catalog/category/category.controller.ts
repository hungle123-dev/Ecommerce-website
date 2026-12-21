import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { Public } from '../../shared/decorators/public.decorator.js';
import { CategoryService } from './category.service.js';
import { categoryTreeSchema } from './dto/category-tree.dto.js';
import type { CategoryTree } from './dto/category-tree.dto.js';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categories: CategoryService) {}

  @Public()
  @Get('tree')
  @ApiOkResponse({ standardSchema: categoryTreeSchema })
  getTree(): Promise<CategoryTree> {
    return this.categories.getTree();
  }
}
