import type { CategoryNode } from '@strideshop/api-client';

/** Các danh mục từ gốc tới đường dẫn cần tìm, dùng làm breadcrumb. Không có thì trả mảng rỗng. */
export function findCategoryTrail(
  categories: CategoryNode[],
  path: string,
): CategoryNode[] {
  const match = categories.find(
    (category) =>
      path === category.path || path.startsWith(`${category.path}/`),
  );
  if (!match) return [];
  if (match.path === path) return [match];

  const rest = findCategoryTrail(match.children, path);
  return rest.length > 0 ? [match, ...rest] : [];
}
