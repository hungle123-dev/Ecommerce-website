import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ACCOUNT_REPOSITORY_PORT } from './application/port/driven/account-repository.port.js';
import { PASSWORD_HASHER_PORT } from './application/port/driven/password-hasher.port.js';
import { RATE_LIMIT_PORT } from './application/port/driven/rate-limit.port.js';
import { SESSION_STORE_PORT } from './application/port/driven/session-store.port.js';
import { VERIFICATION_MAIL_PORT } from './application/port/driven/verification-mail.port.js';
import { ACCOUNT_ADMIN_USE_CASE } from './application/port/driving/account-admin.use-case.js';
import { AUTH_USE_CASE } from './application/port/driving/auth.use-case.js';
import { AUTHENTICATION_QUERY } from './application/port/driving/authentication.query.js';
import { AccountAdminService } from './application/service/account-admin.service.js';
import { AuthService } from './application/service/auth.service.js';
import { AuthenticationService } from './application/service/authentication.service.js';
import { AccountPrismaAdapter } from './infrastructure/adapter/account-prisma.adapter.js';
import { PasswordArgon2Adapter } from './infrastructure/adapter/password-argon2.adapter.js';
import { RateLimitRedisAdapter } from './infrastructure/adapter/rate-limit-redis.adapter.js';
import { SessionRedisAdapter } from './infrastructure/adapter/session-redis.adapter.js';
import { VerificationMailAdapter } from './infrastructure/adapter/verification-mail.adapter.js';
import { IdentityErrorFilter } from './infrastructure/exceptionhandler/identity-error.filter.js';
import { AccountAdminController } from './infrastructure/restapi/admin/account-admin.controller.js';
import { AuthController } from './infrastructure/restapi/public/auth.controller.js';
import { SessionGuard } from './infrastructure/restapi/session.guard.js';

@Module({
  controllers: [AuthController, AccountAdminController],
  providers: [
    { provide: ACCOUNT_REPOSITORY_PORT, useClass: AccountPrismaAdapter },
    { provide: SESSION_STORE_PORT, useClass: SessionRedisAdapter },
    { provide: PASSWORD_HASHER_PORT, useClass: PasswordArgon2Adapter },
    { provide: RATE_LIMIT_PORT, useClass: RateLimitRedisAdapter },
    { provide: VERIFICATION_MAIL_PORT, useClass: VerificationMailAdapter },
    { provide: AUTH_USE_CASE, useClass: AuthService },
    { provide: AUTHENTICATION_QUERY, useClass: AuthenticationService },
    { provide: ACCOUNT_ADMIN_USE_CASE, useClass: AccountAdminService },
    { provide: APP_GUARD, useClass: SessionGuard },
    // Lỗi application -> HTTP
    { provide: APP_FILTER, useClass: IdentityErrorFilter },
  ],
})
export class IdentityModule {}
