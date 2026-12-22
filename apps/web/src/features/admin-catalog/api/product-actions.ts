'use server'

import { COLOR_FAMILIES, MAX_PRICE_VND, PRODUCT_GENDERS } from '@repo/shared'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { getApi } from '@/lib/api/client'
import { type FormState, problemToState, submittedValues } from '@/lib/api/problem'

const uuid = z.uuid()
const version = z.coerce.number().int().min(1)
const optionalUuid = z
  .string()
  .transform((value) => value || null)
  .pipe(z.uuid().nullable())
const price = z.coerce
  .number({ message: 'Nhập giá là số.' })
  .int({ message: 'Giá là số nguyên đồng.' })
  .min(1, { message: 'Giá phải lớn hơn 0.' })
  .max(MAX_PRICE_VND)
const optionalPrice = z
  .string()
  .transform((value) => (value.trim() === '' ? null : Number(value)))
  .pipe(
    z.number().int({ message: 'Giá gạch là số nguyên đồng.' }).min(1).max(MAX_PRICE_VND).nullable(),
  )
const slug = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, {
    message: 'Slug chỉ gồm chữ thường không dấu, số và gạch nối.',
  })

const fieldErrors = (error: z.ZodError) =>
  Object.fromEntries(error.issues.map((issue) => [String(issue.path[0]), issue.message]))
const header = (v: number) => ({ 'If-Match': '"' + v + '"' })

function finish(
  productId: string | null,
  response: Response,
  error: unknown,
  fallback: string,
  ok: string,
): FormState {
  if (response.status === 401) redirect('/login?next=/admin/products')
  if (error) {
    const state = problemToState(error, fallback)
    return response.status === 412
      ? { ...state, message: (state.message ?? fallback) + ' Tải lại trang để lấy bản mới.' }
      : state
  }
  revalidatePath('/admin/products')
  if (productId) revalidatePath('/admin/products/' + productId)
  return { ok: true, message: ok }
}

export async function createProduct(_: FormState, form: FormData): Promise<FormState> {
  const values = submittedValues(form, ['name', 'categoryId'])
  const parsed = z
    .object({
      name: z.string().trim().min(1, { message: 'Nhập tên sản phẩm.' }).max(160),
      categoryId: optionalUuid,
    })
    .safeParse({ name: form.get('name'), categoryId: form.get('categoryId') })
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values }
  const api = await getApi()
  const { data, error, response } = await api.POST('/api/v1/admin/products', { body: parsed.data })
  const state = finish(null, response, error, 'Không tạo được sản phẩm.', 'Đã tạo bản nháp.')
  if (data) redirect('/admin/products/' + data.id)
  return { ...state, values }
}

export async function updateProduct(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      id: uuid,
      version,
      name: z.string().trim().min(1, { message: 'Nhập tên sản phẩm.' }).max(160),
      description: z.string().trim().max(5000),
      gender: z.enum(PRODUCT_GENDERS),
      categoryId: optionalUuid,
    })
    .safeParse(
      Object.fromEntries(
        ['id', 'version', 'name', 'description', 'gender', 'categoryId'].map((k) => [
          k,
          form.get(k),
        ]),
      ),
    )
  if (!parsed.success) return { fields: fieldErrors(parsed.error) }
  const { id, version: v, ...body } = parsed.data
  const api = await getApi()
  const { error, response } = await api.PATCH('/api/v1/admin/products/{id}', {
    params: { path: { id }, header: header(v) },
    body,
  })
  return finish(id, response, error, 'Không lưu được sản phẩm.', 'Đã lưu sản phẩm.')
}

export async function changeProductStatus(
  id: string,
  v: number,
  action: 'unpublish' | 'archive',
): Promise<FormState> {
  if (!uuid.safeParse(id).success) return { message: 'Sản phẩm không hợp lệ.' }
  const api = await getApi()
  const params = { params: { path: { id }, header: header(v) } }
  const { error, response } =
    action === 'archive'
      ? await api.POST('/api/v1/admin/products/{id}/archive', params)
      : await api.POST('/api/v1/admin/products/{id}/unpublish', params)
  return finish(id, response, error, 'Không đổi được trạng thái.', 'Đã đổi trạng thái.')
}

const colorwayShape = {
  slug,
  colorName: z.string().trim().min(1, { message: 'Nhập tên màu.' }).max(40),
  colorFamily: z.enum(COLOR_FAMILIES, { message: 'Chọn nhóm màu.' }),
  priceVnd: price,
  compareAtVnd: optionalPrice,
}
const COLORWAY_FIELDS = ['slug', 'colorName', 'colorFamily', 'priceVnd', 'compareAtVnd']

export async function addColorway(_: FormState, form: FormData): Promise<FormState> {
  const values = submittedValues(form, COLORWAY_FIELDS)
  const rawProductId = form.get('productId')
  const productId = typeof rawProductId === 'string' ? rawProductId : ''
  const parsed = z
    .object(colorwayShape)
    .safeParse(Object.fromEntries(COLORWAY_FIELDS.map((k) => [k, form.get(k) ?? ''])))
  if (!parsed.success || !uuid.safeParse(productId).success) {
    return { fields: parsed.success ? {} : fieldErrors(parsed.error), values }
  }
  const api = await getApi()
  const { error, response } = await api.POST('/api/v1/admin/products/{id}/colorways', {
    params: { path: { id: productId } },
    body: parsed.data,
  })
  const state = finish(productId, response, error, 'Không thêm được màu.', 'Đã thêm màu.')
  return state.ok ? state : { ...state, values }
}

export async function updateColorway(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      id: uuid,
      productId: uuid,
      version,
      status: z.enum(['DRAFT', 'HIDDEN', 'ARCHIVED']).optional(),
      ...colorwayShape,
    })
    .safeParse(
      Object.fromEntries(
        ['id', 'productId', 'version', 'status', ...COLORWAY_FIELDS].map((k) => [
          k,
          form.get(k) ?? undefined,
        ]),
      ),
    )
  if (!parsed.success) return { fields: fieldErrors(parsed.error) }
  const { id, productId, version: v, ...body } = parsed.data
  const api = await getApi()
  const { error, response } = await api.PATCH('/api/v1/admin/colorways/{id}', {
    params: { path: { id }, header: header(v) },
    body,
  })
  return finish(productId, response, error, 'Không lưu được màu.', 'Đã lưu màu.')
}

export async function addSku(_: FormState, form: FormData): Promise<FormState> {
  const values = submittedValues(form, ['code', 'sizeCode', 'sizeSort'])
  const parsed = z
    .object({
      colorwayId: uuid,
      productId: uuid,
      code: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, {
          message: 'Mã SKU gồm chữ hoa, số và gạch nối.',
        }),
      sizeCode: z.string().trim().toUpperCase().min(1, { message: 'Nhập cỡ.' }).max(10),
      sizeSort: z.coerce.number().int().min(0).max(1000),
    })
    .safeParse(
      Object.fromEntries(
        ['colorwayId', 'productId', 'code', 'sizeCode', 'sizeSort'].map((k) => [k, form.get(k)]),
      ),
    )
  if (!parsed.success) return { fields: fieldErrors(parsed.error), values }
  const { colorwayId, productId, ...body } = parsed.data
  const api = await getApi()
  const { error, response } = await api.POST('/api/v1/admin/colorways/{id}/skus', {
    params: { path: { id: colorwayId } },
    body,
  })
  const state = finish(productId, response, error, 'Không thêm được SKU.', 'Đã thêm SKU.')
  return state.ok ? state : { ...state, values }
}

export async function setSkuActive(
  productId: string,
  skuId: string,
  active: boolean,
): Promise<FormState> {
  if (!uuid.safeParse(skuId).success) return { message: 'SKU không hợp lệ.' }
  const api = await getApi()
  const { error, response } = await api.PATCH('/api/v1/admin/skus/{id}', {
    params: { path: { id: skuId } },
    body: { active },
  })
  return finish(
    productId,
    response,
    error,
    'Không đổi được SKU.',
    active ? 'Đã mở bán SKU.' : 'Đã ngừng bán SKU.',
  )
}
