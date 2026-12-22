'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { getApi } from '@/lib/api/client'
import { type FormState, problemToState, submittedValues } from '@/lib/api/problem'

const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'Slug chỉ gồm chữ thường không dấu, số và gạch nối.',
  })
const name = z.string().trim().min(1, { message: 'Nhập tên.' }).max(80)
const parentId = z
  .string()
  .transform((value) => value || null)
  .pipe(z.uuid().nullable())

function finish(response: Response, error: unknown, fallback: string, ok: string): FormState {
  if (response.status === 401) redirect('/login?next=/admin/categories')
  if (error) return problemToState(error, fallback)
  revalidatePath('/admin/categories')
  revalidatePath('/', 'layout')
  return { ok: true, message: ok }
}

export async function createCategory(_: FormState, form: FormData): Promise<FormState> {
  const values = submittedValues(form, ['name', 'slug', 'parentId'])
  const parsed = z
    .object({ name, slug, parentId })
    .safeParse({ name: form.get('name'), slug: form.get('slug'), parentId: form.get('parentId') })
  if (!parsed.success) {
    return {
      fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])),
      values,
    }
  }
  const api = await getApi()
  const { error, response } = await api.POST('/api/v1/admin/categories', {
    body: { ...parsed.data, visible: true },
  })
  const state = finish(response, error, 'Không tạo được danh mục.', 'Đã tạo danh mục.')
  return state.ok ? state : { ...state, values }
}

export async function updateCategory(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ id: z.uuid(), version: z.coerce.number().int().min(1), name, slug, parentId })
    .safeParse({
      id: form.get('id'),
      version: form.get('version'),
      name: form.get('name'),
      slug: form.get('slug'),
      parentId: form.get('parentId'),
    })
  if (!parsed.success) {
    return {
      fields: Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])),
    }
  }
  const { id, version, ...body } = parsed.data
  const api = await getApi()
  const { error, response } = await api.PATCH('/api/v1/admin/categories/{id}', {
    params: { path: { id }, header: { 'If-Match': '"' + version + '"' } },
    body: { ...body, visible: form.has('visible') },
  })
  return finish(response, error, 'Không lưu được danh mục.', 'Đã lưu danh mục.')
}

export async function deleteCategory(id: string, version: number): Promise<FormState> {
  if (!z.uuid().safeParse(id).success) return { message: 'Danh mục không hợp lệ.' }
  const api = await getApi()
  const { error, response } = await api.DELETE('/api/v1/admin/categories/{id}', {
    params: { path: { id }, header: { 'If-Match': '"' + version + '"' } },
  })
  return finish(response, error, 'Không xóa được danh mục.', 'Đã xóa danh mục.')
}

export async function reorderCategories(parent: string | null, ids: string[]): Promise<FormState> {
  const parsed = z
    .object({ parentId: z.uuid().nullable(), ids: z.array(z.uuid()).max(200) })
    .safeParse({ parentId: parent, ids })
  if (!parsed.success) return { message: 'Thứ tự không hợp lệ.' }
  const api = await getApi()
  const { error, response } = await api.PUT('/api/v1/admin/categories/order', {
    body: parsed.data,
  })
  return finish(response, error, 'Không sắp xếp được.', 'Đã đổi thứ tự.')
}
