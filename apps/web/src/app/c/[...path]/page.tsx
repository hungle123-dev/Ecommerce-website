import { notFound } from 'next/navigation'

import { findCategoryTrail } from '@/features/catalog/api/find-category'
import { getCategoryTree } from '@/features/catalog/api/get-category-tree'
import { CategoryView } from '@/features/catalog/views/category-view'

export default async function CategoryPage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  // API lỗi ném ra error.tsx, danh mục không tồn tại hoặc bị ẩn mới là 404
  const trail = findCategoryTrail(await getCategoryTree(), path.map(decodeURIComponent))
  if (!trail) notFound()
  return <CategoryView trail={trail} />
}
