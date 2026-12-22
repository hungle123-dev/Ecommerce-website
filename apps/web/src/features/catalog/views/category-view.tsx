import type { CategoryNode } from '@repo/api-client'
import Link from 'next/link'

export function CategoryView({ trail }: { trail: CategoryNode[] }) {
  const current = trail[trail.length - 1]
  return (
    <div>
      <nav aria-label="Đường dẫn" className="breadcrumb">
        <Link href="/">Trang chủ</Link>
        {trail.map((node) => (
          <span key={node.id}>
            {' / '}
            <Link href={`/c/${node.path}`}>{node.name}</Link>
          </span>
        ))}
      </nav>
      <h1>{current.name}</h1>
      {current.children.length > 0 ? (
        <ul className="subcategories">
          {current.children.map((child) => (
            <li key={child.id}>
              <Link href={`/c/${child.path}`}>{child.name}</Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="notice">
          <p>Chưa có sản phẩm trong danh mục này.</p>
        </div>
      )}
    </div>
  )
}
