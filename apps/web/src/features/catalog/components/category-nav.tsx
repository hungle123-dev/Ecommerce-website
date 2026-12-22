import type { CategoryNode } from '@repo/api-client'
import Link from 'next/link'

export function CategoryNav({ items }: { items: CategoryNode[] | null }) {
  if (items === null) {
    return (
      <span className="nav-note" role="status">
        Không tải được danh mục
      </span>
    )
  }
  return (
    <nav aria-label="Danh mục" className="category-nav">
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <Link href={`/c/${item.path}`}>{item.name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
