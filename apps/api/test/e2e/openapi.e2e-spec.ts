import { createOpenApiDocument } from '../../src/shared/http/openapi.js';
import { createTestApp } from '../setup/create-test-app.js';

// Cập nhật file khi API đổi có chủ đích: pnpm api:generate
it('openapi.json khớp với API hiện tại', async () => {
  const app = await createTestApp();
  const document = JSON.stringify(createOpenApiDocument(app), null, 2);
  await app.close();

  await expect(`${document}\n`).toMatchFileSnapshot(
    '../../../../packages/api-client/openapi.json',
  );
});
