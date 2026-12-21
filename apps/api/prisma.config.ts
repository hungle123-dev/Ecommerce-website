import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// Prisma 7 không tự đọc .env. Biến đã có sẵn trong môi trường được ưu tiên.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // `prisma generate` không cần kết nối nên cho phép thiếu DATABASE_URL.
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
