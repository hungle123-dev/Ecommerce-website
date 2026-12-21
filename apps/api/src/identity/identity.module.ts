import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AccountAdminController } from './account-admin.controller.js';
import { AccountAdminService } from './account-admin.service.js';
import { AccountRepository } from './account.repository.js';
import { AuthTokenService } from './auth-token.service.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { SessionGuard } from './session.guard.js';
import { SessionService } from './session.service.js';

@Module({
  controllers: [AuthController, AccountAdminController],
  providers: [
    AccountRepository,
    AccountAdminService,
    AuthService,
    AuthTokenService,
    PasswordService,
    SessionService,
    { provide: APP_GUARD, useClass: SessionGuard },
  ],
})
export class IdentityModule {}
