import { Injectable } from '@nestjs/common';
import { RateLimiter } from '../../../../shared/redis/rate-limiter.service.js';
import type {
  RateLimitPort,
  RateLimitRule,
} from '../../application/port/driven/rate-limit.port.js';

@Injectable()
export class RateLimitRedisAdapter implements RateLimitPort {
  constructor(private readonly limiter: RateLimiter) {}

  hit(rule: RateLimitRule): Promise<void> {
    return this.limiter.hit(rule);
  }
}
