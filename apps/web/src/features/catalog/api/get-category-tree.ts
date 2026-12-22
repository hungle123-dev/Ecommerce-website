import { api } from '@/lib/api/client'

export async function getCategoryTree() {
  const { data, error } = await api.GET('/api/v1/categories/tree')
  if (error || !data) throw new Error('Cannot load category tree')
  return data.items
}
