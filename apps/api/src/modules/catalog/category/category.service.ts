import { Injectable } from '@nestjs/common';
import { buildCategoryTree } from './category-tree.js';
import { CategoryRepository } from './category.repository.js';
import type { CategoryTree } from './dto/category-tree.dto.js';

@Injectable()
export class CategoryService {
  constructor(private readonly categories: CategoryRepository) {}

  async getTree(): Promise<CategoryTree> {
    return { items: buildCategoryTree(await this.categories.findVisible()) };
  }
}
