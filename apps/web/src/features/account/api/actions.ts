'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { getApi } from '@/lib/api/client'
import { type FormState, problemToState, submittedValues } from '@/lib/api/problem'

import { addressSchema, fieldErrors, profileSchema } from '../schemas/account.schema'

function done(response: Response, error: unknown, fallback: string, ok: string): FormState {
  if (response.status === 401) redirect('/login?next=/account')
  if (error) return problemToState(error, fallback)
  revalidatePath('/account')
  return { ok: true, message: ok }
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const parsed = profileSchema.safeParse({
    fullName: form.get('fullName'),
    phone: form.get('phone'),
  })
  if (!parsed.success) {
    return {
      fields: fieldErrors(parsed.error),
      values: submittedValues(form, ['fullName', 'phone']),
    }
  }
  const api = await getApi()
  const { error, response } = await api.PATCH('/api/v1/me', { body: parsed.data })
  return done(response, error, 'Không lưu được hồ sơ.', 'Đã lưu hồ sơ.')
}

const ADDRESS_FIELDS = ['fullName', 'phone', 'provinceCode', 'wardCode', 'streetLine']

export async function addAddress(_: FormState, form: FormData): Promise<FormState> {
  const parsed = addressSchema.safeParse({
    fullName: form.get('fullName'),
    phone: form.get('phone'),
    provinceCode: form.get('provinceCode'),
    wardCode: form.get('wardCode'),
    streetLine: form.get('streetLine'),
    isDefault: form.has('isDefault'),
  })
  const values = submittedValues(form, ADDRESS_FIELDS)
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values }
  const api = await getApi()
  const { error, response } = await api.POST('/api/v1/me/addresses', { body: parsed.data })
  const state = done(response, error, 'Không thêm được địa chỉ.', 'Đã thêm địa chỉ.')
  return state.ok ? state : { ...state, values }
}

const id = z.uuid()

export async function setDefaultAddress(addressId: string): Promise<FormState> {
  if (!id.safeParse(addressId).success) return { message: 'Địa chỉ không hợp lệ.' }
  const api = await getApi()
  const { error, response } = await api.PATCH('/api/v1/me/addresses/{id}', {
    params: { path: { id: addressId } },
    body: { isDefault: true },
  })
  return done(response, error, 'Không đặt được mặc định.', 'Đã đặt làm mặc định.')
}

export async function deleteAddress(addressId: string): Promise<FormState> {
  if (!id.safeParse(addressId).success) return { message: 'Địa chỉ không hợp lệ.' }
  const api = await getApi()
  const { error, response } = await api.DELETE('/api/v1/me/addresses/{id}', {
    params: { path: { id: addressId } },
  })
  return done(response, error, 'Không xóa được địa chỉ.', 'Đã xóa địa chỉ.')
}
