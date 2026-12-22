import { redirect } from 'next/navigation'

import { getApi } from '@/lib/api/client'

/** Hồ sơ, tài khoản và địa chỉ của phiên hiện tại. Hết phiên thì về trang đăng nhập. */
export async function getAccountPage() {
  const api = await getApi()
  const [me, profile, addresses] = await Promise.all([
    api.GET('/api/v1/auth/me'),
    api.GET('/api/v1/me'),
    api.GET('/api/v1/me/addresses'),
  ])
  if ([me, profile, addresses].some(({ response }) => response.status === 401)) {
    redirect('/login?next=/account')
  }
  if (!me.data || !profile.data || !addresses.data) throw new Error('Cannot load account')
  return { account: me.data, profile: profile.data, addresses: addresses.data.items }
}
