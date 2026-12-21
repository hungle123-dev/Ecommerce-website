import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/e2e/**/*.e2e-spec.ts'],
    // Các test này không chạm PostgreSQL, Redis hay SMTP, chỉ cần URL đúng dạng để qua bước kiểm cấu hình.
    env: {
      DATABASE_URL: 'postgresql://unused:unused@localhost:1/unused',
      REDIS_URL: 'redis://localhost:1',
      SMTP_URL: 'smtp://localhost:1',
    },
  },
});
