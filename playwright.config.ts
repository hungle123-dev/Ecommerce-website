import { defineConfig } from '@playwright/test'
const web = 'http://127.0.0.1:3100'
export default defineConfig({
  testDir: './tests',
  workers: 1,
  reporter: 'list',
  timeout: 45000,
  use: { baseURL: web, channel: process.env.PW_CHANNEL, trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'pnpm --filter @repo/api start',
      url: 'http://127.0.0.1:3101/api/v1/health',
      timeout: 60000,
    },
    { command: 'pnpm --filter @repo/web start', url: web + '/users', timeout: 60000 },
  ],
})
