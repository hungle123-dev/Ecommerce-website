import type { CategoryNode } from './dto/category-tree.dto.js';

export interface CategoryRow {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
}

/**
 * Dựng cây từ các danh mục đang hiện, giữ nguyên thứ tự đầu vào. Con của danh
 * mục bị ẩn không nối được tới gốc nên tự biến mất cùng cả nhánh.
 */
export function buildCategoryTree(
  rows: CategoryRow[],
  parentId: string | null = null,
  parentPath = '',
): CategoryNode[] {
  return rows
    .filter((row) => row.parentId === parentId)
    .map(({ id, name, slug }) => {
      const path = parentPath ? `${parentPath}/${slug}` : slug;
      return {
        id,
        name,
        slug,
        path,
        children: buildCategoryTree(rows, id, path),
      };
    });
}
