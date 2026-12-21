import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/persistence/prisma.service.js';
import type {
  Profile,
  UpdateProfileInput,
} from '../../../application/dto/customer.dto.js';
import type { ProfileRepositoryPort } from '../../../application/port/driven/profile/profile-repository.port.js';

@Injectable()
export class ProfilePrismaAdapter implements ProfileRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async find(accountId: string): Promise<Profile> {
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

  async update(accountId: string, input: UpdateProfileInput): Promise<void> {
    await this.prisma.customerProfile.update({
      where: { accountId },
      data: input,
    });
  }
}
