import type { Metadata } from 'next'

import { getAdminCategories } from '@/features/admin-catalog/api/get-admin-categories'
import {
  getAdminProducts,
  parseProductFilter,
} from '@/features/admin-catalog/api/get-admin-products'
import { AdminProductsView } from '@/features/admin-catalog/views/admin-products-view'

export const metadata: Metadata = { title: 'Sản phẩm · Quản trị StrideShop' }

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const filter = parseProductFilter(await searchParams)
  const [products, categories] = await Promise.all([getAdminProducts(filter), getAdminCategories()])
  return <AdminProductsView products={products} filter={filter} categories={categories} />
}
