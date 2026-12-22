import '@fontsource-variable/inter'
import './globals.css'

import type { Metadata } from 'next'

import { Header } from '@/components/layouts/header'
import { getCurrentAccount } from '@/features/auth/api/get-current-account'
import { AccountMenu } from '@/features/auth/components/account-menu'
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
  const [categories, account] = await Promise.all([
    getCategoryTree().catch(() => null),
    getCurrentAccount().catch(() => null),
  ])
  return (
    <html lang="vi">
      <body>
        <Header
          nav={<CategoryNav items={categories} />}
          account={<AccountMenu account={account} />}
        />
        <main className="wrap">{children}</main>
        <footer className="wrap site-footer">© StrideShop</footer>
      </body>
    </html>
  )
}
