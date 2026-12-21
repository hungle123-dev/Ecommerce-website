import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

const withAccess = {
  profile: { select: { fullName: true } },
  role: {
    select: { permissions: { select: { permissionCode: true } } },
  },
} satisfies Prisma.AccountInclude;

export type AccountWithAccess = Prisma.AccountGetPayload<{
  include: typeof withAccess;
}>;

@Injectable()
export class AccountRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(emailNormalized: string): Promise<AccountWithAccess | null> {
    return this.prisma.account.findUnique({
      where: { emailNormalized },
      include: withAccess,
    });
  }

  findById(id: string): Promise<AccountWithAccess | null> {
    return this.prisma.account.findUnique({
      where: { id },
      include: withAccess,
    });
  }
}
