import { createHash, randomBytes } from 'node:crypto'

/** Token ngẫu nhiên 256 bit gửi cho client. Server chỉ lưu bản băm. */
export function newToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url')
  return { token, hash: hashToken(token) }
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}
