import type { Account, Address, Profile } from '@repo/api-client'
import { MAX_ADDRESSES_PER_ACCOUNT } from '@repo/shared'
import type { ReactNode } from 'react'

import { AddressForm } from '../components/address-form'
import { AddressList } from '../components/address-list'
import { ProfileForm } from '../components/profile-form'

interface AccountViewProps {
  account: Account
  profile: Profile
  addresses: Address[]
  /** Khối nhắc xác minh email do trang truyền vào, tính năng không import lẫn nhau */
  verifyNotice: ReactNode
}

export function AccountView({ account, profile, addresses, verifyNotice }: AccountViewProps) {
  return (
    <div className="account-page">
      <h1>Tài khoản của tôi</h1>
      {!account.emailVerified && verifyNotice}
      <ProfileForm profile={profile} />
      <AddressList addresses={addresses} />
      <AddressForm disabled={addresses.length >= MAX_ADDRESSES_PER_ACCOUNT} />
    </div>
  )
}
