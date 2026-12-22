import { getApi } from '@/lib/api/client'

/** Tài khoản của phiên hiện tại, null nếu chưa đăng nhập hoặc phiên đã mất hiệu lực */
export async function getCurrentAccount() {
  const api = await getApi()
  const { data, response } = await api.GET('/api/v1/auth/me')
  if (response.status === 401) return null
  if (!data) throw new Error('Cannot load current account')
  return data
}
