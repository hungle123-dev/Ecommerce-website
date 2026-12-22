import type { Metadata } from 'next'
import Link from 'next/link'

import { VerifyEmailForm } from '@/features/auth/components/verify-email-form'

export const metadata: Metadata = { title: 'Xác minh email · StrideShop' }

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token } = await searchParams
  if (!token) {
    return (
      <div className="notice">
        <h1>Thiếu liên kết xác minh</h1>
        <p>Mở lại liên kết trong email, hoặc đăng nhập để gửi lại email xác minh.</p>
        <Link className="primary" href="/login?next=/account">
          Đăng nhập
        </Link>
      </div>
    )
  }
  return <VerifyEmailForm token={token} />
}
