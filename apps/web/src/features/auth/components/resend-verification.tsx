'use client'

import { useActionState } from 'react'

import { FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { resendVerification } from '../api/actions'

export function ResendVerification() {
  const [state, action, pending] = useActionState(resendVerification, {} as FormState)
  return (
    <form action={action} className="notice">
      <p>Email của bạn chưa được xác minh. Mở liên kết trong email hoặc gửi lại.</p>
      <FormMessage message={state.message} ok={state.ok} />
      <button className="outline-btn" disabled={pending}>
        Gửi lại email xác minh
      </button>
    </form>
  )
}
