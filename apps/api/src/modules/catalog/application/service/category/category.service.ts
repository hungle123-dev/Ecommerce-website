import { Inject, Injectable } from '@nestjs/common';
import { buildCategoryTree } from '../../../domain/model/category/category-tree.js';
import type { CategoryTree } from '../../dto/category-tree.dto.js';
import { CATEGORY_READ_PORT } from '../../port/driven/category/category-read.port.js';
import type { CategoryReadPort } from '../../port/driven/category/category-read.port.js';
import type { PublicCategoryQuery } from '../../port/driving/category/category.query.js';

@Injectable()
export class PublicCategoryService implements PublicCategoryQuery {
  constructor(
    @Inject(CATEGORY_READ_PORT)
    private readonly categories: CategoryReadPort,
  ) {}

  async getTree(): Promise<CategoryTree> {
    return { items: buildCategoryTree(await this.categories.findVisible()) };
  }
}
