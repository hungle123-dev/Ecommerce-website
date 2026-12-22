import type { Metadata } from 'next'

import { getAdminCategories } from '@/features/admin-catalog/api/get-admin-categories'
import { AdminCategoriesView } from '@/features/admin-catalog/views/admin-categories-view'

export const metadata: Metadata = { title: 'Danh mục · Quản trị StrideShop' }

export default async function AdminCategoriesPage() {
  return <AdminCategoriesView categories={await getAdminCategories()} />
}
