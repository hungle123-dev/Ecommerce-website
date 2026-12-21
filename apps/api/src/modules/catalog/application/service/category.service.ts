import { Inject, Injectable } from '@nestjs/common';
import { buildCategoryTree } from '../../domain/model/category-tree.js';
import type { CategoryTree } from '../dto/category-tree.dto.js';
import { CATEGORY_REPOSITORY_PORT } from '../port/driven/category-repository.port.js';
import type { CategoryRepositoryPort } from '../port/driven/category-repository.port.js';
import type { CategoryQuery } from '../port/driving/category.query.js';

@Injectable()
export class CategoryService implements CategoryQuery {
  constructor(
    @Inject(CATEGORY_REPOSITORY_PORT)
    private readonly categories: CategoryRepositoryPort,
  ) {}

  async getTree(): Promise<CategoryTree> {
    return { items: buildCategoryTree(await this.categories.findVisible()) };
  }
}
