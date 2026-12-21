import { createHash, randomBytes } from 'node:crypto';

export type AuthTokenPurpose = 'VERIFY_EMAIL' | 'RESET_PASSWORD';

/** Bản ghi token để lưu. Database chỉ giữ bản băm, không giữ token. */
export interface NewAuthToken {
  purpose: AuthTokenPurpose;
  tokenHash: string;
  expiresAt: Date;
}

export interface StoredAuthToken {
  purpose: AuthTokenPurpose;
  usedAt: Date | null;
  expiresAt: Date;
}

const TTL_MS: Record<AuthTokenPurpose, number> = {
  VERIFY_EMAIL: 24 * 60 * 60 * 1000,
  RESET_PASSWORD: 60 * 60 * 1000,
};

export const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/** Token gửi qua email và bản ghi tương ứng để lưu. */
export function issueAuthToken(
  purpose: AuthTokenPurpose,
  now = new Date(),
): { token: string; record: NewAuthToken } {
  const token = randomBytes(32).toString('base64url');
  return {
    token,
    record: {
      purpose,
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + TTL_MS[purpose]),
    },
  };
}

/** Token chỉ dùng được đúng mục đích, một lần và trước khi hết hạn. */
export const isUsable = (
  stored: StoredAuthToken,
  purpose: AuthTokenPurpose,
  now: Date,
) => stored.purpose === purpose && !stored.usedAt && stored.expiresAt > now;
