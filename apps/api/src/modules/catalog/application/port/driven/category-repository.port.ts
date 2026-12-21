import type { CategoryRow } from '../../../domain/model/category-tree.js';

/** Cổng ra: đọc danh mục đang hiện. Cài đặt: infrastructure/adapter/category-prisma.adapter.ts. */
export interface CategoryRepositoryPort {
  findVisible(): Promise<CategoryRow[]>;
}

export const CATEGORY_REPOSITORY_PORT = Symbol('CategoryRepositoryPort');
