import type { AdminCategory, AdminProduct } from '@repo/api-client'
import Link from 'next/link'

import { ColorwayCard } from '../components/colorway-card'
import { ColorwayCreateForm } from '../components/colorway-create-form'
import { ProductForm } from '../components/product-form'

export function AdminProductView({
  product,
  categories,
}: {
  product: AdminProduct
  categories: AdminCategory[]
}) {
  return (
    <div className="account-page">
      <Link href="/admin/products" className="nav-note">
        ← Danh sách sản phẩm
      </Link>
      <h1>{product.name}</h1>
      <ProductForm product={product} categories={categories} />
      {product.colorways.map((colorway) => (
        <ColorwayCard key={colorway.id} productId={product.id} colorway={colorway} />
      ))}
      {product.status !== 'ARCHIVED' && <ColorwayCreateForm productId={product.id} />}
    </div>
  )
}
