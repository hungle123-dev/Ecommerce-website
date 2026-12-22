'use client'

import type { Profile } from '@repo/api-client'
import { useActionState } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { updateProfile } from '../api/actions'

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(updateProfile, {} as FormState)
  return (
    <form action={action} className="panel form-grid" noValidate>
      <h2>Hồ sơ</h2>
      <FormMessage message={state.message} ok={state.ok} />
      <Field label="Email" name="email" value={profile.email} readOnly disabled />
      <Field
        label="Họ tên"
        name="fullName"
        defaultValue={state.values?.fullName ?? profile.fullName ?? ''}
        autoComplete="name"
        error={state.fields?.fullName}
      />
      <Field
        label="Số điện thoại"
        name="phone"
        defaultValue={state.values?.phone ?? profile.phone ?? ''}
        autoComplete="tel"
        inputMode="numeric"
        error={state.fields?.phone}
      />
      <button className="primary" disabled={pending}>
        Lưu hồ sơ
      </button>
    </form>
  )
}
