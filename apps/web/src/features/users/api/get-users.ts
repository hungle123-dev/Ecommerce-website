import { api } from '@/lib/api/client'
export async function getUsers() {
  const { data, error } = await api.GET('/api/v1/users')
  if (error || !data) throw new Error('Cannot load users')
  return data
}
