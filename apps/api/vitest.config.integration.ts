import { defineConfig } from 'vitest/config';

// Cần Docker đang chạy. Các file dùng chung một DB tạm nên chạy lần lượt.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['test/integration/**/*.spec.ts'],
    globalSetup: './test/integration/global-setup.ts',
    fileParallelism: false,
    hookTimeout: 60_000,
  },
});
