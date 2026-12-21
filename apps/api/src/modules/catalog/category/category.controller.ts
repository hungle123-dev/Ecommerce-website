import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { CategoryService } from './category.service.js';
import {
  categoryTreeSchema,
  type CategoryTree,
} from './dto/category-tree.dto.js';

@Controller('categories')
export class CategoryController {
  constructor(private readonly categories: CategoryService) {}

  @Get('tree')
  @ApiOkResponse({ standardSchema: categoryTreeSchema })
  getTree(): Promise<CategoryTree> {
    return this.categories.getTree();
  }
}
