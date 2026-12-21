import { execSync } from 'node:child_process';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { inject } from 'vitest';
import { PrismaService } from '../../../shared/persistence/prisma.service.js';
import { RedisService } from '../../../shared/redis/redis.service.js';
import {
  PASSWORD,
  browser,
  createAccount,
  resetRateLimits,
  signIn,
} from '../../../../test/setup/accounts.js';
import {
  mailCountTo,
  readMailTo,
  useTestInfrastructure,
} from '../../../../test/setup/test-environment.js';

/** Vai trò và quyền nằm trong dữ liệu seed, nên nạp trước khi cần tới. */
function seedRoles() {
  execSync('pnpm exec prisma db seed', {
    env: { ...process.env, DATABASE_URL: inject('databaseUrl') },
    stdio: 'pipe',
  });
}

describe('Tài khoản và phiên', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    useTestInfrastructure();
    // AppModule đọc biến môi trường ngay khi được import, nên chỉ import sau khi đặt biến.
    const { createTestApp } =
      await import('../../../../test/setup/create-test-app.js');
    app = await createTestApp();
    prisma = app.get(PrismaService);
    seedRoles();
  });
  beforeEach(() => resetRateLimits(app));
  afterAll(async () => {
    await app.close();
    vi.unstubAllEnvs();
  });

  const tokenFrom = (mail: { text: string }) =>
    /token=([\w-]+)/.exec(mail.text)![1]!;

  describe('đăng ký và xác minh email', () => {
    it('tạo tài khoản chờ xác minh và gửi liên kết', async () => {
      await browser(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'Moi@Example.com ',
          password: PASSWORD,
          fullName: 'Mới',
        })
        .expect(202);

      const account = await prisma.account.findUniqueOrThrow({
        where: { emailNormalized: 'moi@example.com' },
      });
      expect(account.emailVerifiedAt).toBeNull();
      expect(account.passwordHash).not.toContain(PASSWORD);
      const mail = await readMailTo('moi@example.com');
      expect(mail.text).toContain('http://localhost:3000/verify-email?token=');
    });

    it('gửi lặp không tạo bản thứ hai và không lộ email đã tồn tại', async () => {
      const body = {
        email: 'lap@example.com',
        password: PASSWORD,
        fullName: 'Lặp',
      };
      const first = await browser(app).post('/api/v1/auth/register').send(body);
      const again = await browser(app).post('/api/v1/auth/register').send(body);

      expect(again.status).toBe(first.status);
      expect(again.body).toEqual(first.body);
      expect(
        await prisma.account.count({
          where: { emailNormalized: 'lap@example.com' },
        }),
      ).toBe(1);
      await readMailTo('lap@example.com');
      expect(await mailCountTo('lap@example.com')).toBe(1);
    });

    it('từ chối mật khẩu ngắn', async () => {
      const res = await browser(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'ngan@example.com',
          password: '1234567',
          fullName: 'Ngắn',
        })
        .expect(400);
      expect(res.body.errors[0].field).toBe('password');
    });

    it('liên kết xác minh dùng được một lần', async () => {
      const client = browser(app);
      await client.post('/api/v1/auth/register').send({
        email: 'xm@example.com',
        password: PASSWORD,
        fullName: 'Xác minh',
      });
      const token = tokenFrom(await readMailTo('xm@example.com'));

      await client
        .post('/api/v1/auth/verify-email')
        .send({ token })
        .expect(204);
      const account = await prisma.account.findUniqueOrThrow({
        where: { emailNormalized: 'xm@example.com' },
      });
      expect(account.emailVerifiedAt).not.toBeNull();

      const reuse = await client
        .post('/api/v1/auth/verify-email')
        .send({ token })
        .expect(400);
      expect(reuse.body.code).toBe('INVALID_TOKEN');
    });

    it('liên kết hết hạn bị từ chối, xin gửi lại thì liên kết mới dùng được', async () => {
      const client = browser(app);
      await client.post('/api/v1/auth/register').send({
        email: 'het@example.com',
        password: PASSWORD,
        fullName: 'Hết hạn',
      });
      const oldToken = tokenFrom(await readMailTo('het@example.com'));
      await prisma.authToken.updateMany({
        where: { account: { emailNormalized: 'het@example.com' } },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      await client
        .post('/api/v1/auth/verify-email')
        .send({ token: oldToken })
        .expect(400);

      await client
        .post('/api/v1/auth/verify-email/resend')
        .send({ email: 'het@example.com' })
        .expect(202);
      await expect.poll(() => mailCountTo('het@example.com')).toBe(2);
      const newToken = tokenFrom(await readMailTo('het@example.com'));
      await client
        .post('/api/v1/auth/verify-email')
        .send({ token: newToken })
        .expect(204);
    });

    it('xin gửi lại cho email lạ trả cùng kết quả và không gửi mail', async () => {
      const res = await browser(app)
        .post('/api/v1/auth/verify-email/resend')
        .send({ email: 'khong-co@example.com' })
        .expect(202);
      expect(res.body).toEqual({});
      expect(await mailCountTo('khong-co@example.com')).toBe(0);
    });
  });

  describe('đăng nhập và đăng xuất', () => {
    it('cookie phiên HttpOnly, SameSite=Lax và Redis không giữ token gốc', async () => {
      await createAccount(app, 'dn@example.com');
      const res = await browser(app)
        .post('/api/v1/auth/login')
        .send({ email: 'dn@example.com', password: PASSWORD })
        .expect(200);

      const cookie = (res.headers['set-cookie'] as unknown as string[])[0]!;
      expect(cookie).toMatch(/^sid=/);
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      const token = /^sid=([^;]+)/.exec(cookie)![1]!;
      const keys = await app.get(RedisService).run((c) => c.keys('*'));
      expect(keys.some((key) => key.includes(token))).toBe(false);
      expect(res.body).toMatchObject({
        email: 'dn@example.com',
        emailVerified: true,
      });
    });

    it('sai mật khẩu và email lạ nhận cùng một phản hồi', async () => {
      await createAccount(app, 'co@example.com');
      const wrong = await browser(app)
        .post('/api/v1/auth/login')
        .send({ email: 'co@example.com', password: 'sai-mat-khau-1' })
        .expect(401);
      const unknown = await browser(app)
        .post('/api/v1/auth/login')
        .send({ email: 'la@example.com', password: 'sai-mat-khau-1' })
        .expect(401);

      expect(wrong.body.code).toBe('INVALID_CREDENTIALS');
      expect({ ...unknown.body, requestId: 0 }).toEqual({
        ...wrong.body,
        requestId: 0,
      });
    });

    it('đăng nhập mới cấp token mới', async () => {
      await createAccount(app, 'moi-phien@example.com');
      const login = () =>
        request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .set('Origin', 'http://localhost:3000')
          .send({ email: 'moi-phien@example.com', password: PASSWORD });
      const [a, b] = [await login(), await login()];
      expect(a.headers['set-cookie']).not.toEqual(b.headers['set-cookie']);
    });

    it('đăng xuất làm phiên mất hiệu lực', async () => {
      const { client } = await signIn(app, 'dx@example.com');
      await client.get('/api/v1/auth/me').expect(200);

      await client.post('/api/v1/auth/logout').expect(204);

      const res = await client.get('/api/v1/auth/me').expect(401);
      expect(res.body.code).toBe('SESSION_REQUIRED');
    });

    it('mặc định từ chối khi chưa đăng nhập', async () => {
      await browser(app).get('/api/v1/me').expect(401);
      await browser(app).get('/api/v1/auth/me').expect(401);
    });

    it('chặn khi thử sai quá nhiều lần', async () => {
      const attempt = () =>
        browser(app)
          .post('/api/v1/auth/login')
          .send({ email: 'nhieu@example.com', password: 'sai-mat-khau-1' });
      for (let i = 0; i < 10; i++) await attempt().expect(401);

      const res = await attempt().expect(429);
      expect(res.body.code).toBe('TOO_MANY_REQUESTS');
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
    });

    it('Origin lạ không đăng nhập được', async () => {
      await createAccount(app, 'csrf@example.com');
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .set('Origin', 'https://evil.example')
        .send({ email: 'csrf@example.com', password: PASSWORD })
        .expect(403);
    });
  });

  describe('khóa tài khoản', () => {
    it('phiên cũ mất hiệu lực khi bị khóa và không hồi lại khi mở khóa', async () => {
      const { client: admin, account: adminAccount } = await signIn(
        app,
        'qt@example.com',
        { roleCode: 'ADMIN' },
      );
      const { client: user, account } = await signIn(app, 'nd@example.com');
      await user.get('/api/v1/auth/me').expect(200);

      await admin
        .post(`/api/v1/admin/accounts/${account.id}/lock`)
        .send({ reason: 'Nghi ngờ gian lận' })
        .expect(204);

      await user.get('/api/v1/auth/me').expect(401);
      const denied = await browser(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nd@example.com', password: PASSWORD })
        .expect(403);
      expect(denied.body.code).toBe('ACCOUNT_LOCKED');

      await admin
        .post(`/api/v1/admin/accounts/${account.id}/unlock`)
        .send({ reason: 'Đã xác minh' })
        .expect(204);
      await user.get('/api/v1/auth/me').expect(401);
      await browser(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nd@example.com', password: PASSWORD })
        .expect(200);

      const logs = await prisma.auditLog.findMany({
        where: { targetId: account.id },
        orderBy: { createdAt: 'asc' },
      });
      expect(logs.map((log) => log.action)).toEqual([
        'account.lock',
        'account.unlock',
      ]);
      expect(logs[0]).toMatchObject({
        actorId: adminAccount.id,
        reason: 'Nghi ngờ gian lận',
        beforeRedacted: { status: 'ACTIVE' },
        afterRedacted: { status: 'LOCKED' },
      });
      expect(logs[0]!.requestId).toBeTruthy();
    });

    it('chỉ người có quyền quản lý tài khoản mới khóa được', async () => {
      const { client, account } = await signIn(app, 'kho@example.com', {
        roleCode: 'WAREHOUSE',
      });
      const res = await client
        .post(`/api/v1/admin/accounts/${account.id}/lock`)
        .send({ reason: 'thử' })
        .expect(403);
      expect(res.body.code).toBe('FORBIDDEN');
    });

    it('quản trị viên không tự khóa mình', async () => {
      const { client, account } = await signIn(app, 'tukhoa@example.com', {
        roleCode: 'ADMIN',
      });
      const res = await client
        .post(`/api/v1/admin/accounts/${account.id}/lock`)
        .send({ reason: 'thử' })
        .expect(409);
      expect(res.body.code).toBe('CANNOT_LOCK_SELF');
    });
  });

  it('Redis lỗi thì trả 503, không tự cấp quyền', async () => {
    const { client } = await signIn(app, 'redis@example.com');
    await app.get(RedisService).client.close();

    const res = await client.get('/api/v1/auth/me').expect(503);

    expect(res.body.code).toBe('DEPENDENCY_UNAVAILABLE');
  });
});
