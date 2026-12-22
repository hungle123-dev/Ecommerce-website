export const SESSION_COOKIE = 'strideshop_session'

/** Đọc một cookie từ header Cookie, không cần thư viện */
export function readCookie(
  header: string | string[] | undefined,
  name: string,
): string | undefined {
  const raw = Array.isArray(header) ? header.join('; ') : header
  if (!raw) return undefined
  for (const part of raw.split(';')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    if (part.slice(0, index).trim() === name) {
      const value = part.slice(index + 1).trim()
      try {
        return decodeURIComponent(value)
      } catch {
        return undefined
      }
    }
  }
  return undefined
}

export interface SessionCookieOptions {
  secure: boolean
  /** Giây, 0 để xóa cookie */
  maxAge: number
}

/** Cookie phiên: HttpOnly, SameSite=Lax, Path=/, Secure khi chạy HTTPS */
export function serializeSessionCookie(value: string, options: SessionCookieOptions): string {
  const parts = [
    SESSION_COOKIE + '=' + encodeURIComponent(value),
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=' + options.maxAge,
  ]
  if (options.maxAge === 0) parts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT')
  if (options.secure) parts.push('Secure')
  return parts.join('; ')
}
