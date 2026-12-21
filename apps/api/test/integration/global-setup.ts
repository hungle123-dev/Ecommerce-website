import { execSync } from 'node:child_process';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer } from '@testcontainers/redis';
import { GenericContainer, Wait } from 'testcontainers';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
    redisUrl: string;
    smtpUrl: string;
    /** API của Mailpit, để test đọc email đã gửi. */
    mailApiUrl: string;
  }
}

/** Dựng PostgreSQL, Redis và Mailpit tạm. Chạy đúng migration thật để có đủ CHECK viết tay. */
export default async function setup(project: TestProject) {
  const [container, redis, mailpit] = await Promise.all([
    new PostgreSqlContainer('postgres:18-alpine').start(),
    new RedisContainer('redis:8-alpine').start(),
    new GenericContainer('axllent/mailpit:v1.27')
      .withExposedPorts(1025, 8025)
      .withWaitStrategy(Wait.forHttp('/readyz', 8025))
      .start(),
  ]);
  const stopAll = () =>
    Promise.all([container.stop(), redis.stop(), mailpit.stop()]);
  try {
    const databaseUrl = container.getConnectionUri();
    execSync('pnpm exec prisma migrate deploy', {
      env: { ...process.env, DATABASE_URL: databaseUrl },
      stdio: 'pipe',
    });
    project.provide('databaseUrl', databaseUrl);
    project.provide('redisUrl', redis.getConnectionUrl());
    project.provide(
      'smtpUrl',
      `smtp://${mailpit.getHost()}:${mailpit.getMappedPort(1025)}`,
    );
    project.provide(
      'mailApiUrl',
      `http://${mailpit.getHost()}:${mailpit.getMappedPort(8025)}`,
    );
  } catch (error) {
    await stopAll();
    throw error;
  }
  return async () => {
    await stopAll();
  };
}
