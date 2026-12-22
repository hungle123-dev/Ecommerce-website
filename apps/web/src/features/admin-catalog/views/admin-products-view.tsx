import type { AdminCategory, AdminProductSummary } from '@repo/api-client'
import Link from 'next/link'

import type { ProductFilter } from '../api/get-admin-products'
import { ProductCreateForm } from '../components/product-create-form'
import { STATUS_LABELS } from '../labels'

interface Props {
  products: { items: AdminProductSummary[]; total: number; page: number; pageSize: number }
  filter: ProductFilter
  categories: AdminCategory[]
}

export function AdminProductsView({ products, filter, categories }: Props) {
  const pages = Math.max(1, Math.ceil(products.total / products.pageSize))
  const href = (page: number) => {
    const params = new URLSearchParams()
    if (filter.q) params.set('q', filter.q)
    if (filter.status) params.set('status', filter.status)
    params.set('page', String(page))
    return '/admin/products?' + params.toString()
  }
  return (
    <div className="account-page">
      <h1>Sản phẩm</h1>
      <form className="toolbar-form" role="search">
        <label className="field">
          <span>Tìm theo tên</span>
          <input name="q" defaultValue={filter.q} />
        </label>
        <label className="field">
          <span>Trạng thái</span>
          <select name="status" defaultValue={filter.status ?? ''}>
            <option value="">Tất cả</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="outline-btn">Lọc</button>
      </form>
      {products.items.length === 0 ? (
        <p className="notice">Không có sản phẩm phù hợp.</p>
      ) : (
        <ul className="panel address-list">
          {products.items.map((item) => (
            <li key={item.id} aria-label={'Sản phẩm ' + item.name}>
              <div>
                <Link href={'/admin/products/' + item.id}>
                  <strong>{item.name}</strong>
                </Link>
                <span className="badge">{STATUS_LABELS[item.status]}</span>
                <div className="nav-note">
                  {item.categoryName ?? 'Chưa có danh mục'} · {item.colorwayCount} màu
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <nav aria-label="Phân trang" className="row-actions">
        {filter.page > 1 && <Link href={href(filter.page - 1)}>← Trước</Link>}
        <span className="nav-note">
          Trang {filter.page}/{pages} · {products.total} sản phẩm
        </span>
        {filter.page < pages && <Link href={href(filter.page + 1)}>Sau →</Link>}
      </nav>
      <ProductCreateForm categories={categories} />
    </div>
  )
}
