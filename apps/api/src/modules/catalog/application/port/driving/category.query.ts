import type { CategoryTree } from '../../dto/category-tree.dto.js';

/** Cổng vào: cây danh mục cho cửa hàng. Cài đặt: application/service/category.service.ts. */
export interface CategoryQuery {
  getTree(): Promise<CategoryTree>;
}

export const CATEGORY_QUERY = Symbol('CategoryQuery');
