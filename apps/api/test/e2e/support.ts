import type { INestApplication } from '@nestjs/common'

import { createApp } from '../../src/bootstrap'
import { setLogSink } from '../../src/common/logging/logger'

export interface TestServer {
  app: INestApplication
  url: string
  logs: Array<Record<string, unknown>>
  close: () => Promise<void>
}

/** Dựng app thật trên cổng ngẫu nhiên, gom log vào mảng thay vì in ra stdout */
export async function startServer(): Promise<TestServer> {
  const logs: Array<Record<string, unknown>> = []
  setLogSink((line) => logs.push(JSON.parse(line) as Record<string, unknown>))
  const { app } = await createApp()
  await app.listen(0, '127.0.0.1')
  const url = (await app.getUrl()).replace('[::1]', '127.0.0.1')
  return {
    app,
    url,
    logs,
    close: async () => {
      await app.close()
      setLogSink()
    },
  }
}
