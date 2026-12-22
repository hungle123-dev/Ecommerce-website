import { Injectable } from '@nestjs/common'

import { ApiException } from '../../common/errors/api-exception'
import { ERROR_CODES } from '../../common/errors/error-codes'
import { RedisService } from './redis.service'

export interface RateLimitResult {
  allowed: boolean
  /** Số giây đến khi cửa sổ hiện tại hết hạn */
  retryAfter: number
}

/** Giới hạn tần suất theo cửa sổ cố định: INCR rồi đặt hạn ở lần đầu */
@Injectable()
export class RateLimiter {
  constructor(private readonly redis: RedisService) {}

  async hit(key: string, limit: number, windowSeconds: number): Promise<RateLimitResult> {
    const redisKey = 'rl:' + key
    const [[, count], , [, ttl]] = (await this.redis
      .multi()
      .incr(redisKey)
      .expire(redisKey, windowSeconds, 'NX')
      .ttl(redisKey)
      .exec()) as [[null, number], [null, number], [null, number]]
    return { allowed: count <= limit, retryAfter: ttl > 0 ? ttl : windowSeconds }
  }

  /** Như hit(), vượt giới hạn thì ném 429 kèm Retry-After */
  async enforce(key: string, limit: number, windowSeconds: number): Promise<void> {
    const result = await this.hit(key, limit, windowSeconds)
    if (!result.allowed) {
      throw new ApiException(429, ERROR_CODES.TOO_MANY_REQUESTS, undefined, {
        headers: { 'Retry-After': String(result.retryAfter) },
      })
    }
  }
}
