import type { AdminCategory } from '@repo/api-client'

import { CategoryCreateForm } from '../components/category-create-form'
import { CategoryRow } from '../components/category-row'

export function AdminCategoriesView({ categories }: { categories: AdminCategory[] }) {
  return (
    <div className="account-page">
      <h1>Danh mục</h1>
      <p className="nav-note">
        Tối đa 4 cấp. Ẩn danh mục cha làm cả nhánh biến mất với khách, cài đặt riêng của con được
        giữ nguyên.
      </p>
      {categories.length === 0 ? (
        <p className="notice">Chưa có danh mục nào.</p>
      ) : (
        <ul className="panel category-list">
          {categories.map((item) => (
            <CategoryRow
              key={item.id + ':' + item.version}
              item={item}
              categories={categories}
              siblings={categories.filter((other) => other.parentId === item.parentId)}
            />
          ))}
        </ul>
      )}
      <CategoryCreateForm categories={categories} />
    </div>
  )
}
