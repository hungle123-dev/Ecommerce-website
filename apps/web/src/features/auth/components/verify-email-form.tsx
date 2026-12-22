'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { verifyEmail } from '../api/actions'

/** Đổi token bằng POST khi người dùng bấm nút, trình quét email mở liên kết không làm mất token */
export function VerifyEmailForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(verifyEmail, {} as FormState)
  if (state.ok) {
    return (
      <div className="auth-form">
        <h1>Xác minh thành công</h1>
        <FormMessage message={state.message} ok />
        <Link className="primary" href="/account">
          Đến tài khoản
        </Link>
      </div>
    )
  }
  return (
    <form action={action} className="auth-form">
      <h1>Xác minh email</h1>
      <FormMessage message={state.message} />
      <input type="hidden" name="token" value={token} />
      <button className="primary" disabled={pending}>
        {pending ? 'Đang xác minh…' : 'Xác nhận email'}
      </button>
    </form>
  )
}
