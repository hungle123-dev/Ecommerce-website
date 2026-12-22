import { createHash } from 'node:crypto'

import type { PrismaClient } from '../../src/generated/prisma/client'

export type SeedDb = PrismaClient

// ID cố định theo khóa nghiệp vụ, để chạy lại seed không sinh bản ghi mới
export function stableId(key: string): string {
  const hex = createHash('sha1')
    .update('strideshop:' + key)
    .digest('hex')
  const variant = ((parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80).toString(16)
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    '5' + hex.slice(13, 16),
    variant + hex.slice(18, 20),
    hex.slice(20, 32),
  ].join('-')
}
