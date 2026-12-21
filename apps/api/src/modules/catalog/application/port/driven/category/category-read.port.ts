import type { CategoryRow } from '../../../../domain/model/category/category-tree.js';

/** Cổng ra: đọc danh mục đang hiện (mô hình đọc, không qua aggregate). Cài đặt: infrastructure/adapter/category/category-read.prisma.adapter.ts. */
export interface CategoryReadPort {
  findVisible(): Promise<CategoryRow[]>;
}

export const CATEGORY_READ_PORT = Symbol('CategoryReadPort');
