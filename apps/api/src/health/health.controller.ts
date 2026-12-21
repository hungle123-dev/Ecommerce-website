import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { Public } from '../shared/http/decorators/public.decorator.js';
import { z } from 'zod';
import { ApiException } from '../shared/http/errors/api.exception.js';
import { PrismaService } from '../shared/persistence/prisma.service.js';
import { RedisService } from '../shared/redis/redis.service.js';

const healthSchema = z.object({ status: z.literal('ok') });
type Health = z.infer<typeof healthSchema>;

const READY_TIMEOUT_MS = 2_000;

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /** Liveness: tiến trình còn phản hồi. Không kiểm tra DB, để DB lỗi không làm API bị khởi động lại. */
  @Get()
  @ApiOkResponse({ standardSchema: healthSchema })
  check(): Health {
    return { status: 'ok' };
  }

  /** Readiness: sẵn sàng nhận request, tức là kết nối được PostgreSQL và Redis (giữ phiên). */
  @Get('ready')
  @ApiOkResponse({ standardSchema: healthSchema })
  async ready(): Promise<Health> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        Promise.all([
          this.prisma.$queryRaw`SELECT 1`,
          this.redis.client.ping(),
        ]),
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('Quá thời gian chờ PostgreSQL hoặc Redis')),
            READY_TIMEOUT_MS,
          );
        }),
      ]);
    } catch (cause) {
      throw new ApiException(
        HttpStatus.SERVICE_UNAVAILABLE,
        'DEPENDENCY_UNAVAILABLE',
        undefined,
        { cause },
      );
    } finally {
      clearTimeout(timer);
    }
    return { status: 'ok' };
  }
}
