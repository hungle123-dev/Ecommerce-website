import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiException } from '../shared/errors/api.exception.js';
import { PrismaService } from '../database/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import type { AccountStatus } from '../generated/prisma/client.js';
import { SessionService } from './session.service.js';

@Injectable()
export class AccountAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sessions: SessionService,
  ) {}

  /** Khóa tài khoản và thu hồi mọi phiên đang mở. */
  async lock(
    actorId: string,
    accountId: string,
    reason: string,
  ): Promise<void> {
    if (actorId === accountId) {
      throw new ApiException(
        HttpStatus.CONFLICT,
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

  private changeStatus(
    actorId: string,
    accountId: string,
    status: AccountStatus,
    reason: string,
  ): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      const account = await tx.account.findUnique({
        where: { id: accountId },
        select: { status: true },
      });
      if (!account) {
        throw new ApiException(HttpStatus.NOT_FOUND, 'ACCOUNT_NOT_FOUND');
      }
      if (account.status === status) return;

      await tx.account.update({ where: { id: accountId }, data: { status } });
      await this.audit.record(tx, {
        actorId,
        action: status === 'LOCKED' ? 'account.lock' : 'account.unlock',
        targetType: 'account',
        targetId: accountId,
        before: { status: account.status },
        after: { status },
        reason,
      });
    });
  }
}
