import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { getAdminCategories } from '@/features/admin-catalog/api/get-admin-categories'
import { getAdminProduct } from '@/features/admin-catalog/api/get-admin-products'
import { AdminProductView } from '@/features/admin-catalog/views/admin-product-view'

export const metadata: Metadata = { title: 'Sửa sản phẩm · Quản trị StrideShop' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function AdminProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const [product, categories] = await Promise.all([getAdminProduct(id), getAdminCategories()])
  return <AdminProductView product={product} categories={categories} />
}
