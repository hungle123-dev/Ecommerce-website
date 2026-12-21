import { Inject, Injectable } from '@nestjs/common';
import type { Profile, UpdateProfileInput } from '../../dto/customer.dto.js';
import { PROFILE_REPOSITORY_PORT } from '../../port/driven/profile/profile-repository.port.js';
import type { ProfileRepositoryPort } from '../../port/driven/profile/profile-repository.port.js';
import type { ProfileUseCase } from '../../port/driving/profile/profile.use-case.js';

@Injectable()
export class ProfileService implements ProfileUseCase {
  constructor(
    @Inject(PROFILE_REPOSITORY_PORT)
    private readonly profiles: ProfileRepositoryPort,
  ) {}

  /** Luôn đọc theo tài khoản của phiên, không nhận ID từ client. */
  get(accountId: string): Promise<Profile> {
    return this.profiles.find(accountId);
  }

  async update(accountId: string, input: UpdateProfileInput): Promise<Profile> {
    await this.profiles.update(accountId, input);
    return this.profiles.find(accountId);
  }
}
