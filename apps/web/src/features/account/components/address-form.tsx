'use client'

import { useActionState } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { addAddress } from '../api/actions'

export function AddressForm({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState(addAddress, {} as FormState)
  return (
    <form action={action} className="panel form-grid" noValidate key={state.ok ? 'reset' : 'form'}>
      <h2>Thêm địa chỉ</h2>
      <FormMessage message={state.message} ok={state.ok} />
      <Field
        label="Người nhận"
        name="fullName"
        defaultValue={state.values?.fullName}
        autoComplete="name"
        error={state.fields?.fullName}
      />
      <Field
        label="Số điện thoại"
        name="phone"
        defaultValue={state.values?.phone}
        inputMode="numeric"
        error={state.fields?.phone}
      />
      <Field
        label="Mã tỉnh, thành"
        name="provinceCode"
        defaultValue={state.values?.provinceCode}
        inputMode="numeric"
        error={state.fields?.provinceCode}
      />
      <Field
        label="Mã phường, xã"
        name="wardCode"
        defaultValue={state.values?.wardCode}
        inputMode="numeric"
        error={state.fields?.wardCode}
      />
      <Field
        label="Số nhà, tên đường"
        name="streetLine"
        defaultValue={state.values?.streetLine}
        error={state.fields?.streetLine}
      />
      <label className="checkbox">
        <input type="checkbox" name="isDefault" /> Đặt làm mặc định
      </label>
      <button className="primary" disabled={pending || disabled}>
        Thêm địa chỉ
      </button>
      {disabled && <p className="nav-note">Bạn đã lưu đủ 10 địa chỉ.</p>}
    </form>
  )
}
