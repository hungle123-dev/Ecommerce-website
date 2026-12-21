import { Body, Controller, Get, Logger, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { z } from 'zod';
import { createOpenApiDocument } from '../../src/shared/http/openapi.js';
import { Public } from '../../src/shared/http/decorators/public.decorator.js';
import { captureLogs, createTestApp } from '../setup/create-test-app.js';

const itemSchema = z.object({
  skuId: z.uuid(),
  quantity: z.int().min(1).max(10),
});

const ORIGIN = 'http://localhost:3000';

@Public()
@Controller('test-only')
class TestOnlyController {
  private readonly logger = new Logger('TestOnly');

  @Post('items')
  create(@Body({ schema: itemSchema }) body: z.infer<typeof itemSchema>) {
    return body;
  }

  @Get('crash')
  async crash() {
    await Promise.resolve();
    this.logger.log('trước khi lỗi', { email: 'an@example.com' });
    throw new Error('mật khẩu DB là bí-mật-123');
  }
}

describe('Hợp đồng HTTP chung (e2e)', () => {
  let app: NestExpressApplication;
  let logs: ReturnType<typeof captureLogs>;
  const skuId = '0198f1c2-7b7e-7c3a-9d53-2f6f0c1f7a10';

  beforeAll(async () => {
    app = await createTestApp([TestOnlyController]);
  });
  beforeEach(() => {
    logs = captureLogs();
  });
  afterEach(() => logs.restore());
  afterAll(() => app.close());

  const http = () => request(app.getHttpServer());

  it('input sai trả 400 kèm từng trường', async () => {
    const res = await http()
      .post('/api/v1/test-only/items')
      .set('Origin', ORIGIN)
      .send({ skuId: 'x', quantity: 11 })
      .expect(400)
      .expect('Content-Type', /application\/problem\+json/);

    expect(res.body).toMatchObject({
      status: 400,
      code: 'VALIDATION_FAILED',
      requestId: res.headers['x-request-id'],
      errors: [{ field: 'skuId' }, { field: 'quantity' }],
    });
  });

  it('bỏ trường ngoài hợp đồng', async () => {
    const res = await http()
      .post('/api/v1/test-only/items')
      .set('Origin', ORIGIN)
      .send({ skuId, quantity: 2, priceVnd: 1 })
      .expect(201);
    expect(res.body).toEqual({ skuId, quantity: 2 });
  });

  it.each([
    ['JSON hỏng', '{"quantity":', 400, 'BAD_REQUEST'],
    [
      'body quá lớn',
      JSON.stringify({ a: 'x'.repeat(200_000) }),
      413,
      'PAYLOAD_TOO_LARGE',
    ],
  ])('%s trả đúng dạng lỗi', async (_name, body, status, code) => {
    const res = await http()
      .post('/api/v1/test-only/items')
      .set('Origin', ORIGIN)
      .type('json')
      .send(body)
      .expect(status);
    expect(res.body).toMatchObject({
      status,
      code,
      requestId: res.headers['x-request-id'],
    });
  });

  it('đường dẫn lạ trả 404 và không lặp lại URL', async () => {
    const res = await http().get('/api/v1/khong-co?token=abc').expect(404);
    expect(res.body).toMatchObject({ code: 'NOT_FOUND' });
    expect(res.text).not.toContain('abc');
  });

  it('lỗi ngoài dự kiến: giấu chi tiết, log cùng requestId', async () => {
    const requestId = 'test-request-0001';
    const res = await http()
      .get('/api/v1/test-only/crash?token=abc')
      .set('X-Request-Id', requestId)
      .expect(500);

    expect(res.headers['x-request-id']).toBe(requestId);
    expect(res.body).toMatchObject({ code: 'INTERNAL_ERROR', requestId });
    expect(res.text).not.toContain('bí-mật-123');

    await vi.waitFor(() =>
      expect(logs.records()).toContainEqual(
        expect.objectContaining({
          message: 'request',
          requestId,
          path: '/api/v1/test-only/crash',
          status: 500,
        }),
      ),
    );
    const records = logs.records();
    expect(records).toHaveLength(3);
    expect(records.every((r) => r.requestId === requestId)).toBe(true);
    expect(logs.text()).toContain('bí-mật-123');
    expect(logs.text()).not.toContain('an@example.com');
    expect(logs.text()).not.toContain('token=abc');
  });

  it('không dùng lại X-Request-Id sai dạng', async () => {
    const res = await http()
      .get('/api/v1/health')
      .set('X-Request-Id', 'gia mao "level":"error"');
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it.each([
    ['không có Origin', undefined],
    ['Origin lạ', 'https://evil.example'],
  ])('request ghi bị chặn khi %s', async (_name, origin) => {
    const req = request(app.getHttpServer()).post('/api/v1/test-only/items');
    if (origin) req.set('Origin', origin);

    const res = await req.send({ skuId, quantity: 1 }).expect(403);

    expect(res.body).toMatchObject({ code: 'ORIGIN_NOT_ALLOWED' });
  });

  it('request đọc không cần Origin', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(200);
  });

  it('OpenAPI lấy mô tả từ chính schema dùng để kiểm tra', () => {
    const paths = createOpenApiDocument(app).paths;
    const operation = paths['/test-only/items']?.post;
    const text = JSON.stringify(operation);
    expect(text).toContain('"maximum":10');
    expect(text).toContain('#/components/schemas/Problem');
  });
});
