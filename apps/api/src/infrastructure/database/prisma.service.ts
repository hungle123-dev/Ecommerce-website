import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'

import { env } from '../../config/env'
import { PrismaClient } from '../../generated/prisma/client'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) })
  }
  async onModuleInit() {
    await this.$connect()
  }
  /** Kiểm tra kết nối bằng SELECT 1, quá thời hạn thì báo lỗi để readiness không treo */
  async ping(timeoutMs = 2000): Promise<void> {
    let timer: NodeJS.Timeout | undefined
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Database ping timed out')), timeoutMs)
    })
    try {
      await Promise.race([this.$queryRaw`SELECT 1`, timeout])
    } finally {
      clearTimeout(timer)
    }
  }
  async onModuleDestroy() {
    await this.$disconnect()
  }
}
