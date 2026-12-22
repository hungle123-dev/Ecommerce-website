import '@fontsource-variable/inter'
import './globals.css'

import type { Metadata } from 'next'

import { Header } from '@/components/layouts/header'
import { getCategoryTree } from '@/features/catalog/api/get-category-tree'
import { CategoryNav } from '@/features/catalog/components/category-nav'

// Menu đọc từ API ở mỗi request, không được đóng băng lúc build
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'StrideShop',
  description: 'Giày, đồ thể thao và phụ kiện cho người chạy bộ',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Menu lỗi không được làm sập cả trang, nên chỉ hiện ghi chú thay cho menu
  const categories = await getCategoryTree().catch(() => null)
  return (
    <html lang="vi">
      <body>
        <Header nav={<CategoryNav items={categories} />} />
        <main className="wrap">{children}</main>
        <footer className="wrap site-footer">© StrideShop</footer>
      </body>
    </html>
  )
}
