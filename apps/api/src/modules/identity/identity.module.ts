import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'

import { AuthGuard } from '../../common/auth/auth.guard'
import { SESSION_RESOLVER } from '../../common/auth/principal'
import { DatabaseModule } from '../../infrastructure/database/database.module'
import { MailModule } from '../../infrastructure/mail/mail.module'
import { RedisModule } from '../../infrastructure/redis/redis.module'
import { AdminAccountsController } from './admin-accounts.controller'
import { IdentityController } from './identity.controller'
import { IdentityRepository } from './identity.repository'
import { IdentityService } from './identity.service'
import { SessionRepository } from './session.repository'
import { LoginUseCase } from './use-cases/login.use-case'
import { RegisterUseCase } from './use-cases/register.use-case'
import { ResendVerificationUseCase } from './use-cases/resend-verification.use-case'

@Module({
  imports: [DatabaseModule, RedisModule, MailModule],
  controllers: [IdentityController, AdminAccountsController],
  providers: [
    IdentityRepository,
    SessionRepository,
    IdentityService,
    RegisterUseCase,
    LoginUseCase,
    ResendVerificationUseCase,
    // common/auth hỏi phiên qua cổng này, không import module Identity
    { provide: SESSION_RESOLVER, useExisting: IdentityService },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [IdentityService],
})
export class IdentityModule {}
