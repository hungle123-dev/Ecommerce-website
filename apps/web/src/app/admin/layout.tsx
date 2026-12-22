import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { getCurrentAccount } from '@/features/auth/api/get-current-account'

/** Khu quản trị chỉ dành cho nhân viên. Khách thấy 404 để không lộ đường dẫn. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const account = await getCurrentAccount()
  if (!account) redirect('/login?next=/admin/categories')
  if (account.permissions.length === 0) notFound()
  return (
    <div className="admin-shell">
      <nav aria-label="Quản trị" className="admin-nav">
        <Link href="/admin/categories">Danh mục</Link>
        <Link href="/admin/products">Sản phẩm</Link>
      </nav>
      <div>{children}</div>
    </div>
  )
}
