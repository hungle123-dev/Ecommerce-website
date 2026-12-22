import type { Metadata } from 'next'

import { getAccountPage } from '@/features/account/api/get-account'
import { AccountView } from '@/features/account/views/account-view'
import { ResendVerification } from '@/features/auth/components/resend-verification'

export const metadata: Metadata = { title: 'Tài khoản · StrideShop' }

export default async function AccountPage() {
  const data = await getAccountPage()
  return <AccountView {...data} verifyNotice={<ResendVerification />} />
}
