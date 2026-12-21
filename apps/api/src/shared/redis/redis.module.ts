import { Global, Module } from '@nestjs/common';
import { RateLimiter } from './rate-limiter.service.js';
import { RedisService } from './redis.service.js';

@Global()
@Module({
  providers: [RedisService, RateLimiter],
  exports: [RedisService, RateLimiter],
})
export class RedisModule {}
