import { Module } from '@nestjs/common'

import { HealthController } from './common/health.controller'
import { UsersModule } from './modules/users/users.module'
@Module({ imports: [UsersModule], controllers: [HealthController] })
export class AppModule {}
