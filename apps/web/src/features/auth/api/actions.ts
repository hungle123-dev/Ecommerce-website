'use server'

import { redirect } from 'next/navigation'

import { applySessionCookie, getApi } from '@/lib/api/client'
import { type FormState, problemToState, safeNextPath, submittedValues } from '@/lib/api/problem'

import { fieldErrors, loginSchema, registerSchema } from '../schemas/auth.schema'

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const values = submittedValues(form, ['email'])
  const parsed = loginSchema.safeParse({ email: form.get('email'), password: form.get('password') })
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values }
  const api = await getApi()
  const { error, response } = await api.POST('/api/v1/auth/login', { body: parsed.data })
  if (error) return { ...problemToState(error, 'Không đăng nhập được. Vui lòng thử lại.'), values }
  await applySessionCookie(response)
  redirect(safeNextPath(form.get('next')))
}

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    email: form.get('email'),
    password: form.get('password'),
    confirm: form.get('confirm'),
  })
  const values = submittedValues(form, ['email'])
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values }
  const { email, password } = parsed.data
  const api = await getApi()
  const { error } = await api.POST('/api/v1/auth/register', { body: { email, password } })
  if (error) return { ...problemToState(error, 'Không đăng ký được. Vui lòng thử lại.'), values }
  return {
    ok: true,
    message: 'Đã gửi email xác minh. Mở liên kết trong email rồi đăng nhập để tiếp tục.',
  }
}

export async function logout(): Promise<void> {
  const api = await getApi()
  const { response } = await api.POST('/api/v1/auth/logout')
  await applySessionCookie(response)
  redirect('/')
}

export async function verifyEmail(_: FormState, form: FormData): Promise<FormState> {
  const token = form.get('token')
  if (typeof token !== 'string' || token.length < 20) {
    return { message: 'Liên kết xác minh không hợp lệ.' }
  }
  const api = await getApi()
  const { error } = await api.POST('/api/v1/auth/verify-email', { body: { token } })
  if (error) return problemToState(error, 'Không xác minh được email.')
  return { ok: true, message: 'Email đã được xác minh.' }
}

export async function resendVerification(_: FormState): Promise<FormState> {
  const api = await getApi()
  const { error, response } = await api.POST('/api/v1/auth/verify-email/resend')
  if (response.status === 401) redirect('/login?next=/account')
  if (error) return problemToState(error, 'Không gửi lại được email.')
  return { ok: true, message: 'Đã gửi lại email xác minh.' }
}
