import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { ApiException } from '../common/errors/api.exception.js';
import { PrismaService } from '../infrastructure/database/prisma.service.js';

const healthSchema = z.object({ status: z.literal('ok') });
type Health = z.infer<typeof healthSchema>;

const READY_TIMEOUT_MS = 2_000;

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Liveness: tiến trình còn phản hồi. Không kiểm tra DB, để DB lỗi không làm API bị khởi động lại. */
  @Get()
  @ApiOkResponse({ standardSchema: healthSchema })
  check(): Health {
    return { status: 'ok' };
  }

  /** Readiness: sẵn sàng nhận request, tức là kết nối được PostgreSQL. */
  @Get('ready')
  @ApiOkResponse({ standardSchema: healthSchema })
  async ready(): Promise<Health> {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.prisma.$queryRaw`SELECT 1`,
        new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error('Quá thời gian chờ PostgreSQL')),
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
