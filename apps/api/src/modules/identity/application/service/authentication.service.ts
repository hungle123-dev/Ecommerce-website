import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '../../../../shared/auth/auth-user.js';
import { UseCaseError } from '../../../../shared/errors/use-case-error.js';
import { isLocked } from '../../domain/model/account.js';
import { toSessionUser } from '../dto/auth.dto.js';
import { ACCOUNT_REPOSITORY_PORT } from '../port/driven/account-repository.port.js';
import type { AccountRepositoryPort } from '../port/driven/account-repository.port.js';
import { SESSION_STORE_PORT } from '../port/driven/session-store.port.js';
import type { SessionStorePort } from '../port/driven/session-store.port.js';
import type { AuthenticationQuery } from '../port/driving/authentication.query.js';

/**
 * Quyền và trạng thái khóa được đọc từ PostgreSQL ở mỗi request,
 * nên đổi quyền hay khóa tài khoản có hiệu lực ngay.
 */
@Injectable()
export class AuthenticationService implements AuthenticationQuery {
  constructor(
    @Inject(SESSION_STORE_PORT) private readonly sessions: SessionStorePort,
    @Inject(ACCOUNT_REPOSITORY_PORT)
    private readonly accounts: AccountRepositoryPort,
  ) {}

  async authenticate(
    token: string | undefined,
    requiredPermissions: string[],
  ): Promise<AuthUser> {
    const accountId = token ? await this.sessions.find(token) : null;
    const account = accountId ? await this.accounts.findById(accountId) : null;
    if (!account || isLocked(account)) {
      throw new UseCaseError('unauthenticated', 'SESSION_REQUIRED');
    }

    const user = toSessionUser(account);
    if (!requiredPermissions.every((code) => user.permissions.includes(code))) {
      throw new UseCaseError('forbidden', 'FORBIDDEN');
    }
    return {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      permissions: user.permissions,
    };
  }
}
