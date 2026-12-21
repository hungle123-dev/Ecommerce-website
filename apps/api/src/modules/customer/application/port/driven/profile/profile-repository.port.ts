import type { Profile, UpdateProfileInput } from '../../../dto/customer.dto.js';

/** Cổng ra: hồ sơ khách hàng. Cài đặt: infrastructure/adapter/profile-prisma.adapter.ts. */
export interface ProfileRepositoryPort {
  find(accountId: string): Promise<Profile>;
  update(accountId: string, input: UpdateProfileInput): Promise<void>;
}

export const PROFILE_REPOSITORY_PORT = Symbol('ProfileRepositoryPort');
