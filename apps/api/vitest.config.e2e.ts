import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/e2e/**/*.e2e-spec.ts'],
    // Kiểm tra health không chạm DB, chỉ cần URL đúng dạng để qua bước kiểm cấu hình.
    env: { DATABASE_URL: 'postgresql://unused:unused@localhost:1/unused' },
  },
});
