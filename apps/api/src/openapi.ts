import { writeFile } from 'node:fs/promises'

import { createApp } from './bootstrap'
async function exportOpenApi() {
  const { app, document } = await createApp()
  try {
    await writeFile(
      '../../packages/api-client/openapi.json',
      JSON.stringify(document, null, 2) + '\n',
    )
  } finally {
    await app.close()
  }
}
void exportOpenApi()
