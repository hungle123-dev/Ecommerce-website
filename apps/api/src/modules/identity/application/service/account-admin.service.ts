import { Inject, Injectable } from '@nestjs/common';
import { UseCaseError } from '../../../../shared/errors/use-case-error.js';
import type { AccountStatus } from '../../domain/model/account.js';
import { ACCOUNT_REPOSITORY_PORT } from '../port/driven/account-repository.port.js';
import type { AccountRepositoryPort } from '../port/driven/account-repository.port.js';
import { SESSION_STORE_PORT } from '../port/driven/session-store.port.js';
import type { SessionStorePort } from '../port/driven/session-store.port.js';
import type { AccountAdminUseCase } from '../port/driving/account-admin.use-case.js';

@Injectable()
export class AccountAdminService implements AccountAdminUseCase {
  constructor(
    @Inject(ACCOUNT_REPOSITORY_PORT)
    private readonly accounts: AccountRepositoryPort,
    @Inject(SESSION_STORE_PORT) private readonly sessions: SessionStorePort,
  ) {}

  /** Khóa tài khoản và thu hồi mọi phiên đang mở. */
  async lock(
    actorId: string,
    accountId: string,
    reason: string,
  ): Promise<void> {
    if (actorId === accountId) {
      throw new UseCaseError(
        'conflict',
        'CANNOT_LOCK_SELF',
        'Bạn không thể tự khóa tài khoản của mình.',
      );
    }
    await this.changeStatus(actorId, accountId, 'LOCKED', reason);
    await this.sessions.destroyAll(accountId);
  }

  /** Mở khóa không làm các phiên cũ hoạt động trở lại, người dùng phải đăng nhập mới. */
  unlock(actorId: string, accountId: string, reason: string): Promise<void> {
    return this.changeStatus(actorId, accountId, 'ACTIVE', reason);
  }

  private async changeStatus(
    actorId: string,
    accountId: string,
    status: AccountStatus,
    reason: string,
  ): Promise<void> {
    const found = await this.accounts.changeStatus({
      actorId,
      accountId,
      status,
      reason,
    });
    if (!found) throw new UseCaseError('not_found', 'ACCOUNT_NOT_FOUND');
  }
}
