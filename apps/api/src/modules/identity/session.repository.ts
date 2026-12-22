import { Injectable } from '@nestjs/common'

import { RedisService } from '../../infrastructure/redis/redis.service'
import { newToken } from './domain/token'

export interface StoredSession {
  accountId: string
  createdAt: string
}

const sessionKey = (hash: string) => 'session:' + hash
const indexKey = (accountId: string) => 'account-sessions:' + accountId

/** Phiên trong Redis: chỉ lưu bản băm token và chỉ mục theo tài khoản để thu hồi hết */
@Injectable()
export class SessionRepository {
  constructor(private readonly redis: RedisService) {}

  /** Tạo phiên mới, trả token gốc cho cookie và bản băm làm định danh phiên */
  async create(accountId: string, ttlSeconds: number): Promise<{ token: string; id: string }> {
    const { token, hash } = newToken()
    const value: StoredSession = { accountId, createdAt: new Date().toISOString() }
    await this.redis
      .multi()
      .set(sessionKey(hash), JSON.stringify(value), 'EX', ttlSeconds)
      .sadd(indexKey(accountId), hash)
      .expire(indexKey(accountId), ttlSeconds, 'GT')
      .expire(indexKey(accountId), ttlSeconds, 'NX')
      .exec()
    return { token, id: hash }
  }

  async find(hash: string): Promise<StoredSession | null> {
    const raw = await this.redis.get(sessionKey(hash))
    return raw ? (JSON.parse(raw) as StoredSession) : null
  }

  async delete(hash: string, accountId: string): Promise<void> {
    await this.redis.multi().del(sessionKey(hash)).srem(indexKey(accountId), hash).exec()
  }

  /** Thu hồi mọi phiên của tài khoản (khóa tài khoản, đặt lại mật khẩu) */
  async deleteAllFor(accountId: string): Promise<number> {
    const hashes = await this.redis.smembers(indexKey(accountId))
    const removed = hashes.length > 0 ? await this.redis.del(...hashes.map(sessionKey)) : 0
    await this.redis.del(indexKey(accountId))
    return removed
  }
}
