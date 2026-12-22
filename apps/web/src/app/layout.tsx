import '@fontsource-variable/inter'
import './globals.css'

import type { Metadata } from 'next'

import { Header } from '@/components/layouts/header'

export const metadata: Metadata = {
  title: 'Thành viên · StrideShop',
  description: 'Quản lý thành viên trong không gian làm việc StrideShop',
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <Header />
        <main className="wrap">{children}</main>
      </body>
    </html>
  )
}
