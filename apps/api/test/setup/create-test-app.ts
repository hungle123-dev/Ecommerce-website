import type { Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/configure-app.js';
import { AppLogger } from '../../src/infrastructure/logging/app-logger.js';

/** Dựng ứng dụng như main.ts. `controllers` là route chỉ có trong test. */
export async function createTestApp(
  controllers: Type[] = [],
): Promise<NestExpressApplication> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers,
  }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  app.useLogger(new AppLogger('json'));
  configureApp(app);
  await app.init();
  return app;
}

/** Thu các dòng log JSON ghi ra stdout và stderr. */
export function captureLogs() {
  const lines: string[] = [];
  const spies = [process.stdout, process.stderr].map((stream) =>
    vi.spyOn(stream, 'write').mockImplementation((chunk) => {
      lines.push(String(chunk));
      return true;
    }),
  );
  return {
    text: () => lines.join(''),
    records: () =>
      lines
        .filter((line) => line.startsWith('{'))
        .map((line) => JSON.parse(line) as Record<string, unknown>),
    restore: () => spies.forEach((spy) => spy.mockRestore()),
  };
}
