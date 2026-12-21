import type { Profile, UpdateProfileInput } from '../../../dto/customer.dto.js';

/** Cổng vào: hồ sơ của khách đang đăng nhập. Cài đặt: application/service/profile.service.ts. */
export interface ProfileUseCase {
  get(accountId: string): Promise<Profile>;
  update(accountId: string, input: UpdateProfileInput): Promise<Profile>;
}

export const PROFILE_USE_CASE = Symbol('ProfileUseCase');
