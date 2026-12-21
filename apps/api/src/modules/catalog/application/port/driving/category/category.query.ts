import type { CategoryTree } from '../../../dto/category-tree.dto.js';

/** Cổng vào: cây danh mục cho cửa hàng, không cần đăng nhập. Cài đặt: application/service/category/category.service.ts. */
export interface PublicCategoryQuery {
  getTree(): Promise<CategoryTree>;
}

export const PUBLIC_CATEGORY_QUERY = Symbol('PublicCategoryQuery');
