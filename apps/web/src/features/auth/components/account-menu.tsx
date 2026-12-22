import type { Account } from '@repo/api-client'
import Link from 'next/link'

import { logout } from '../api/actions'

export function AccountMenu({ account }: { account: Account | null }) {
  if (!account) {
    return (
      <div className="account-menu">
        <Link href="/login">Đăng nhập</Link>
        <Link href="/register">Đăng ký</Link>
      </div>
    )
  }
  return (
    <div className="account-menu">
      <Link href="/account">{account.email}</Link>
      <form action={logout}>
        <button className="link-btn">Đăng xuất</button>
      </form>
    </div>
  )
}
