import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { Profile, UpdateProfileInput } from './dto/customer.dto.js';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  /** Luôn đọc theo tài khoản của phiên, không nhận ID từ client. */
  async get(accountId: string): Promise<Profile> {
    const account = await this.prisma.account.findUniqueOrThrow({
      where: { id: accountId },
      include: { profile: true },
    });
    return {
      id: account.id,
      email: account.emailNormalized,
      emailVerified: account.emailVerifiedAt !== null,
      fullName: account.profile?.fullName ?? '',
      phone: account.profile?.phone ?? null,
    };
  }

  async update(accountId: string, input: UpdateProfileInput): Promise<Profile> {
    await this.prisma.customerProfile.update({
      where: { accountId },
      data: input,
    });
    return this.get(accountId);
  }
}
