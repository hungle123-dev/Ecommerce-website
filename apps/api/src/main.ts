import { SwaggerModule } from '@nestjs/swagger'

import { createApp } from './bootstrap'
import { env } from './config/env'
async function bootstrap() {
  const { app, document } = await createApp()
  SwaggerModule.setup('docs', app, document)
  app.enableShutdownHooks()
  await app.listen(env.PORT, '127.0.0.1')
  console.log('Swagger http://127.0.0.1:' + env.PORT + '/docs')
}
void bootstrap()
