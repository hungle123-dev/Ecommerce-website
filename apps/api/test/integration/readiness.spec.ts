import request from 'supertest';
import { useTestInfrastructure } from '../setup/test-environment.js';

it('readiness trả 200 khi kết nối được PostgreSQL và Redis', async () => {
  useTestInfrastructure();
  // AppModule đọc biến môi trường ngay khi được import, nên chỉ import sau khi đặt biến.
  const { createTestApp } = await import('../setup/create-test-app.js');
  const app = await createTestApp();
  try {
    await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200)
      .expect({ status: 'ok' });
  } finally {
    await app.close();
    vi.unstubAllEnvs();
  }
});
