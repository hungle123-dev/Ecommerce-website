import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { captureLogs, createTestApp } from '../setup/create-test-app.js';

// Cấu hình e2e trỏ DATABASE_URL tới cổng không có ai lắng nghe.
describe('Health khi không có DB (e2e)', () => {
  let app: NestExpressApplication;
  let logs: ReturnType<typeof captureLogs>;

  beforeAll(async () => {
    logs = captureLogs();
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    logs.restore();
  });

  it('liveness vẫn trả 200', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('readiness trả 503 và không lộ chi tiết kết nối', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(503);

    expect(res.body).toEqual({
      type: 'about:blank',
      title: 'Service Unavailable',
      status: 503,
      code: 'DEPENDENCY_UNAVAILABLE',
      requestId: res.headers['x-request-id'],
    });
  });

  it('không phục vụ đường dẫn thiếu prefix', async () => {
    await request(app.getHttpServer()).get('/health').expect(404);
  });
});
