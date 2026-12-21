import { Controller, Get } from '@nestjs/common';

/** Liveness: chỉ cho biết tiến trình còn phản hồi. Readiness kiểm tra DB được thêm ở M09. */
@Controller('health')
export class HealthController {
  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
