'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { api } from '@/lib/api/client'

import { userSchema } from '../schemas/user.schema'

// API trả Problem Details, nên đọc `code` ổn định thay vì đoán theo mã HTTP
function result({ response, error }: { response: Response; error?: { code: string } }) {
  if (error?.code === 'EMAIL_ALREADY_USED') return 'Email đã được sử dụng.'
  if (error?.code === 'NOT_FOUND') return 'Thành viên không còn tồn tại. Vui lòng tải lại trang.'
  if (!response.ok) return 'Không thể lưu thay đổi. Hãy kiểm tra thông tin.'
  revalidatePath('/users')
  return null
}
export async function saveUser(id: string | null, form: FormData) {
  if (id !== null && !z.uuid().safeParse(id).success) return 'Mã thành viên không hợp lệ.'
  const parsed = userSchema.safeParse({
    name: form.get('name'),
    email: form.get('email'),
    role: form.get('role'),
    active: form.has('active'),
  })
  if (!parsed.success) return parsed.error.issues[0].message
  const body = parsed.data
  const outcome = id
    ? await api.PUT('/api/v1/users/{id}', { params: { path: { id } }, body })
    : await api.POST('/api/v1/users', { body })
  return result(outcome)
}
export async function deleteUser(id: string) {
  if (!z.uuid().safeParse(id).success) return 'Mã thành viên không hợp lệ.'
  return result(await api.DELETE('/api/v1/users/{id}', { params: { path: { id } } }))
}
