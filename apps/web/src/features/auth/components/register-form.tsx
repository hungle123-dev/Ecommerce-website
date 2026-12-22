'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { register } from '../api/actions'

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, {} as FormState)
  if (state.ok) {
    return (
      <div className="auth-form">
        <h1>Kiểm tra hộp thư</h1>
        <FormMessage message={state.message} ok />
        <Link className="primary" href="/login">
          Đến trang đăng nhập
        </Link>
      </div>
    )
  }
  return (
    <form action={action} className="auth-form" noValidate>
      <h1>Tạo tài khoản</h1>
      <FormMessage message={state.message} />
      <Field
        label="Email"
        name="email"
        defaultValue={state.values?.email}
        type="email"
        autoComplete="email"
        required
        error={state.fields?.email}
      />
      <Field
        label="Mật khẩu"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        error={state.fields?.password}
      />
      <Field
        label="Nhập lại mật khẩu"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        error={state.fields?.confirm}
      />
      <button className="primary" disabled={pending}>
        {pending ? 'Đang gửi…' : 'Đăng ký'}
      </button>
      <p>
        Đã có tài khoản? <Link href="/login">Đăng nhập</Link>
      </p>
    </form>
  )
}
