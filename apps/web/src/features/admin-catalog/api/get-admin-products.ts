import { notFound, redirect } from 'next/navigation'

import { getApi } from '@/lib/api/client'

type Status = 'DRAFT' | 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED'
const STATUSES: readonly string[] = ['DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED']

export interface ProductFilter {
  q?: string
  status?: Status
  page: number
}

/** Bộ lọc nằm trên URL để chia sẻ và quay lại được */
export function parseProductFilter(
  params: Record<string, string | string[] | undefined>,
): ProductFilter {
  const one = (key: string) => (typeof params[key] === 'string' ? params[key] : undefined)
  const status = one('status')
  const page = Number(one('page') ?? '1')
  return {
    q: one('q')?.trim().slice(0, 80) || undefined,
    status: status && STATUSES.includes(status) ? (status as Status) : undefined,
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  }
}

export async function getAdminProducts(filter: ProductFilter) {
  const api = await getApi()
  const { data, response } = await api.GET('/api/v1/admin/products', {
    params: { query: { ...filter, pageSize: 20 } },
  })
  if (response.status === 401) redirect('/login?next=/admin/products')
  if (response.status === 403) notFound()
  if (!data) throw new Error('Cannot load admin products')
  return data
}

export async function getAdminProduct(id: string) {
  const api = await getApi()
  const { data, response } = await api.GET('/api/v1/admin/products/{id}', {
    params: { path: { id } },
  })
  if (response.status === 401) redirect('/login?next=/admin/products/' + id)
  if (response.status === 403 || response.status === 404 || response.status === 400) notFound()
  if (!data) throw new Error('Cannot load admin product')
  return data
}
