import { Injectable, OnModuleDestroy } from '@nestjs/common'
import Redis from 'ioredis'

import { env } from '../../config/env'

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor() {
    // lazyConnect: sinh OpenAPI không cần Redis chạy. Mỗi lệnh thử lại tối đa một lần
    // để request lỗi nhanh thay vì treo khi Redis mất.
    super(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1 })
  }

  /** PING có thời hạn cho readiness */
  async check(timeoutMs = 2000): Promise<void> {
    let timer: NodeJS.Timeout | undefined
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Redis ping timed out')), timeoutMs)
    })
    try {
      await Promise.race([this.ping(), timeout])
    } finally {
      clearTimeout(timer)
    }
  }

  async onModuleDestroy() {
    if (this.status !== 'end' && this.status !== 'wait') await this.quit()
  }
}
