import { hash } from '@node-rs/argon2';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request, { type Test } from 'supertest';
import { PrismaService } from '../../src/shared/persistence/prisma.service.js';
import { RedisService } from '../../src/shared/redis/redis.service.js';
import { WEB_ORIGIN } from './test-environment.js';

export const PASSWORD = 'Mat-khau-dung-1';

/** Client giữ cookie như trình duyệt, luôn gửi Origin của trang web. */
export function browser(app: NestExpressApplication) {
  return request.agent(app.getHttpServer()).use((req: Test) => {
    void req.set('Origin', WEB_ORIGIN);
  });
}

export type Browser = ReturnType<typeof browser>;

interface AccountOptions {
  roleCode?: string;
  verified?: boolean;
}

/** Tạo tài khoản thẳng trong DB, bỏ qua đăng ký và email. */
export async function createAccount(
  app: NestExpressApplication,
  email: string,
  { roleCode, verified = true }: AccountOptions = {},
) {
  const prisma = app.get(PrismaService);
  const role = roleCode
    ? await prisma.role.findUniqueOrThrow({ where: { code: roleCode } })
    : null;
  return prisma.account.create({
    data: {
      emailNormalized: email,
      passwordHash: await hash(PASSWORD),
      emailVerifiedAt: verified ? new Date() : null,
      roleId: role?.id,
      profile: { create: { fullName: 'Người Thử' } },
    },
  });
}

/** Tài khoản đã đăng nhập, trả client mang cookie phiên. */
export async function signIn(
  app: NestExpressApplication,
  email: string,
  options?: AccountOptions,
) {
  const account = await createAccount(app, email, options);
  const client = browser(app);
  await client
    .post('/api/v1/auth/login')
    .send({ email, password: PASSWORD })
    .expect(200);
  return { account, client };
}

/** Xóa bộ đếm giới hạn tần suất để các test không ảnh hưởng nhau. */
export async function resetRateLimits(app: NestExpressApplication) {
  await app.get(RedisService).run((client) => client.flushAll());
}
