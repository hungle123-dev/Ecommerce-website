import { defineConfig } from 'vitest/config';

// Cần Docker đang chạy. Các file dùng chung một DB tạm nên chạy lần lượt.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.int.spec.ts', 'test/integration/**/*.spec.ts'],
    globalSetup: './test/integration/global-setup.ts',
    fileParallelism: false,
    // Test có gọi Prisma CLI nên cần lâu hơn mặc định.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
