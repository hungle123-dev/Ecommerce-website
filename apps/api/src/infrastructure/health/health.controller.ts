import { Controller, Get } from '@nestjs/common'
import { ApiOkResponse, ApiTags } from '@nestjs/swagger'

import { ApiException } from '../../common/errors/api-exception'
import { ApiProblemResponses } from '../../common/errors/api-problem-response.decorator'
import { ERROR_CODES } from '../../common/errors/error-codes'
import { log } from '../../common/logging/logger'
import { PrismaService } from '../database/prisma.service'
import { RedisService } from '../redis/redis.service'

const statusSchema = (value: string) => ({
  type: 'object',
  required: ['status'],
  properties: { status: { type: 'string', example: value } },
})

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly db: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /** Liveness: tiến trình còn chạy, không chạm hạ tầng */
  @Get()
  @ApiOkResponse({ schema: statusSchema('ok') })
  check() {
    return { status: 'ok' }
  }

  /** Readiness: sẵn sàng nhận request khi PostgreSQL và Redis đều trả lời được */
  @Get('ready')
  @ApiOkResponse({ schema: statusSchema('ready') })
  @ApiProblemResponses(503)
  async ready() {
    try {
      await this.db.ping()
    } catch (error) {
      log('warn', 'readiness_failed', { dependency: 'postgresql', error: String(error) })
      throw new ApiException(
        503,
        ERROR_CODES.DEPENDENCY_UNAVAILABLE,
        'Cơ sở dữ liệu chưa sẵn sàng.',
        {
          cause: error,
        },
      )
    }
    try {
      await this.redis.check()
    } catch (error) {
      log('warn', 'readiness_failed', { dependency: 'redis', error: String(error) })
      throw new ApiException(503, ERROR_CODES.DEPENDENCY_UNAVAILABLE, 'Redis chưa sẵn sàng.', {
        cause: error,
      })
    }
    return { status: 'ready' }
  }
}
