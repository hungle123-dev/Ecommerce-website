import { notFound, redirect } from 'next/navigation'

import { getApi } from '@/lib/api/client'

export async function getAdminCategories() {
  const api = await getApi()
  const { data, response } = await api.GET('/api/v1/admin/categories')
  if (response.status === 401) redirect('/login?next=/admin/categories')
  if (response.status === 403) notFound()
  if (!data) throw new Error('Cannot load admin categories')
  return data.items
}
