import { randomBytes, scrypt, type ScryptOptions, timingSafeEqual } from 'node:crypto'

import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@repo/shared'

// scrypt có sẵn trong Node, không cần thư viện native. Tham số ghi vào chuỗi băm để đổi sau được.
const PARAMS = { N: 16384, r: 8, p: 1 }
const KEY_LENGTH = 64

function derive(password: string, salt: Buffer, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    )
  })
}

/** Lỗi chính sách mật khẩu, null nếu hợp lệ */
export function passwordPolicyError(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return 'Mật khẩu cần ít nhất ' + PASSWORD_MIN_LENGTH + ' ký tự.'
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return 'Mật khẩu tối đa ' + PASSWORD_MAX_LENGTH + ' ký tự.'
  }
  if (password.trim().length === 0) return 'Mật khẩu không được chỉ gồm khoảng trắng.'
  return null
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const key = await derive(password, salt, PARAMS)
  return [
    'scrypt',
    PARAMS.N,
    PARAMS.r,
    PARAMS.p,
    salt.toString('base64'),
    key.toString('base64'),
  ].join('$')
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, n, r, p, salt, hash] = stored.split('$')
  if (algorithm !== 'scrypt' || !salt || !hash) return false
  const expected = Buffer.from(hash, 'base64')
  const key = await derive(password, Buffer.from(salt, 'base64'), {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  })
  return key.length === expected.length && timingSafeEqual(key, expected)
}

let dummy: Promise<string> | undefined
/** Băm giả để thời gian trả lời khi email không tồn tại giống khi sai mật khẩu */
export function dummyPasswordHash(): Promise<string> {
  dummy ??= hashPassword('dummy-password-for-timing')
  return dummy
}
