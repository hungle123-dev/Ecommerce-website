'use client'

import type { Address } from '@repo/api-client'
import { useState, useTransition } from 'react'

import { FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { deleteAddress, setDefaultAddress } from '../api/actions'

export function AddressList({ addresses }: { addresses: Address[] }) {
  const [state, setState] = useState<FormState>({})
  const [pending, startTransition] = useTransition()
  const run = (task: () => Promise<FormState>) =>
    startTransition(async () => setState(await task()))

  if (addresses.length === 0) {
    return <p className="notice">Chưa có địa chỉ nào. Thêm địa chỉ đầu tiên ở form bên dưới.</p>
  }
  return (
    <div className="panel">
      <h2>Sổ địa chỉ</h2>
      <FormMessage message={state.message} ok={state.ok} />
      <ul className="address-list">
        {addresses.map((address) => (
          <li key={address.id} aria-label={'Địa chỉ ' + address.streetLine}>
            <div>
              <strong>{address.fullName}</strong> · {address.phone}
              {address.isDefault && <span className="badge">Mặc định</span>}
              <div className="nav-note">
                {address.streetLine}, phường {address.wardCode}, tỉnh {address.provinceCode}
              </div>
            </div>
            <div className="address-actions">
              {!address.isDefault && (
                <button
                  className="outline-btn"
                  disabled={pending}
                  onClick={() => run(() => setDefaultAddress(address.id))}
                >
                  Đặt mặc định
                </button>
              )}
              <button
                className="danger"
                disabled={pending}
                onClick={() => run(() => deleteAddress(address.id))}
              >
                Xóa
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
