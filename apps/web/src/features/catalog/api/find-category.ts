import type { CategoryNode } from '@repo/api-client'

/** Đi theo từng đoạn slug từ gốc, trả về chuỗi tổ tiên tới nút cuối hoặc null nếu không có */
export function findCategoryTrail(items: CategoryNode[], path: string[]): CategoryNode[] | null {
  const trail: CategoryNode[] = []
  let level = items
  for (const slug of path) {
    const node = level.find((item) => item.slug === slug)
    if (!node) return null
    trail.push(node)
    level = node.children
  }
  return trail.length > 0 ? trail : null
}
