import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiException } from '../shared/errors/api.exception.js';
import { RedisService } from './redis.service.js';

interface Limit {
  /** Tên hành động cùng đối tượng bị giới hạn, ví dụ `login:ip:1.2.3.4`. */
  key: string;
  max: number;
  windowSeconds: number;
}

@Injectable()
export class RateLimiter {
  constructor(private readonly redis: RedisService) {}

  /** Đếm một lần thử, vượt giới hạn thì ném 429 kèm thời gian chờ. */
  async hit({ key, max, windowSeconds }: Limit): Promise<void> {
    const redisKey = `rate:${key}`;
    const { count, ttl } = await this.redis.run(async (client) => {
      const count = await client.incr(redisKey);
      if (count === 1) await client.expire(redisKey, windowSeconds);
      return { count, ttl: await client.ttl(redisKey) };
    });
    if (count <= max) return;

    const wait = Math.max(ttl, 1);
    throw new ApiException(
      HttpStatus.TOO_MANY_REQUESTS,
      'TOO_MANY_REQUESTS',
      'Thao tác quá nhanh, bạn thử lại sau ít phút.',
      { retryAfterSeconds: wait },
    );
  }
}
