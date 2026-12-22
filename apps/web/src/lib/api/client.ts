import 'server-only'

import { createApiClient } from '@repo/api-client'
import { cookies, headers } from 'next/headers'

const baseUrl = process.env.API_URL ?? 'http://127.0.0.1:3101'
export const SESSION_COOKIE = 'strideshop_session'

/** Client không gắn phiên, cho dữ liệu công khai như cây danh mục */
export const api = createApiClient(baseUrl)

/**
 * Client theo request: chỉ chuyển tiếp cookie phiên và IP của khách (cho rate limit),
 * không chuyển toàn bộ header của trình duyệt.
 */
export async function getApi() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const forwardedFor = (await headers()).get('x-forwarded-for')
  const forward: Record<string, string> = {}
  if (token) forward.cookie = SESSION_COOKIE + '=' + encodeURIComponent(token)
  if (forwardedFor) forward['x-forwarded-for'] = forwardedFor
  return createApiClient(baseUrl, forward)
}

/** Chép cookie phiên API vừa đặt hoặc xóa sang trình duyệt. Chỉ gọi trong Server Action. */
export async function applySessionCookie(response: Response) {
  const header = response.headers
    .getSetCookie()
    .find((item) => item.startsWith(SESSION_COOKIE + '='))
  if (!header) return
  const [pair, ...attributes] = header.split(';').map((part) => part.trim())
  const value = decodeURIComponent(pair.slice(SESSION_COOKIE.length + 1))
  const maxAge = Number(
    attributes.find((item) => item.toLowerCase().startsWith('max-age='))?.split('=')[1] ?? 0,
  )
  const store = await cookies()
  if (!value || maxAge <= 0) {
    store.delete(SESSION_COOKIE)
    return
  }
  store.set(SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge,
  })
}
