'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { Field, FormMessage } from '@/components/forms/field'
import type { FormState } from '@/lib/api/problem'

import { login } from '../api/actions'

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, {} as FormState)
  return (
    <form action={action} className="auth-form" noValidate>
      <h1>Đăng nhập</h1>
      <FormMessage message={state.message} />
      <input type="hidden" name="next" value={next ?? '/account'} />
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
        autoComplete="current-password"
        required
        error={state.fields?.password}
      />
      <button className="primary" disabled={pending}>
        {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </button>
      <p>
        Chưa có tài khoản? <Link href="/register">Đăng ký</Link>
      </p>
    </form>
  )
}
