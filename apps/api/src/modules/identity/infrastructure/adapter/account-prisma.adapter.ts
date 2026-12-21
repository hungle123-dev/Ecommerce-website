import { Injectable } from '@nestjs/common';
import { AuditService } from '../../../../shared/audit/audit.service.js';
import { PrismaService } from '../../../../shared/persistence/prisma.service.js';
import type { Prisma } from '../../../../generated/prisma/client.js';
import type { Account } from '../../domain/model/account/account.js';
import { isUsable } from '../../domain/model/account/auth-token.js';
import type { NewAuthToken } from '../../domain/model/account/auth-token.js';
import type {
  AccountRepositoryPort,
  NewAccount,
  StatusChange,
} from '../../application/port/driven/account-repository.port.js';

const withAccess = {
  profile: { select: { fullName: true } },
  role: {
    select: { permissions: { select: { permissionCode: true } } },
  },
} satisfies Prisma.AccountInclude;

type AccountWithAccess = Prisma.AccountGetPayload<{
  include: typeof withAccess;
}>;

const toAccount = (row: AccountWithAccess): Account => ({
  id: row.id,
  email: row.emailNormalized,
  passwordHash: row.passwordHash,
  status: row.status,
  emailVerifiedAt: row.emailVerifiedAt,
  fullName: row.profile?.fullName ?? '',
  permissions: row.role?.permissions.map((item) => item.permissionCode) ?? [],
});

@Injectable()
export class AccountPrismaAdapter implements AccountRepositoryPort {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findByEmail(email: string): Promise<Account | null> {
    const row = await this.prisma.account.findUnique({
      where: { emailNormalized: email },
      include: withAccess,
    });
    return row && toAccount(row);
  }

  async findById(id: string): Promise<Account | null> {
    const row = await this.prisma.account.findUnique({
      where: { id },
      include: withAccess,
    });
    return row && toAccount(row);
  }

  register(account: NewAccount, token: NewAuthToken): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      const { id } = await tx.account.create({
        data: {
          emailNormalized: account.email,
          passwordHash: account.passwordHash,
          profile: { create: { fullName: account.fullName } },
        },
        select: { id: true },
      });
      await this.saveToken(tx, id, token);
    });
  }

  issueToken(accountId: string, token: NewAuthToken): Promise<void> {
    return this.prisma.$transaction(async (tx) => {
      await tx.authToken.deleteMany({
        where: { accountId, purpose: token.purpose, usedAt: null },
      });
      await this.saveToken(tx, accountId, token);
    });
  }

  verifyEmail(tokenHash: string, now: Date): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const found = await tx.authToken.findUnique({ where: { tokenHash } });
      if (!found || !isUsable(found, 'VERIFY_EMAIL', now)) return false;

      const { count } = await tx.authToken.updateMany({
        where: { id: found.id, usedAt: null },
        data: { usedAt: now },
      });
      if (count !== 1) return false;

      await tx.account.update({
        where: { id: found.accountId },
        data: { emailVerifiedAt: now },
      });
      return true;
    });
  }

  changeStatus(change: StatusChange): Promise<boolean> {
    const { actorId, accountId, status, reason } = change;
    return this.prisma.$transaction(async (tx) => {
      const account = await tx.account.findUnique({
        where: { id: accountId },
        select: { status: true },
      });
      if (!account) return false;
      if (account.status === status) return true;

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
      return true;
    });
  }

  private async saveToken(
    tx: Prisma.TransactionClient,
    accountId: string,
    token: NewAuthToken,
  ): Promise<void> {
    await tx.authToken.create({ data: { accountId, ...token } });
  }
}
