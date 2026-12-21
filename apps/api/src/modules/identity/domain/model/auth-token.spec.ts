import { hashToken, isUsable, issueAuthToken } from './auth-token.js';

const now = new Date('2026-01-01T00:00:00Z');

describe('auth token', () => {
  it('chỉ lưu bản băm của token', () => {
    const { token, record } = issueAuthToken('VERIFY_EMAIL', now);

    expect(record.tokenHash).toBe(hashToken(token));
    expect(record.tokenHash).not.toContain(token);
    expect(record.expiresAt.getTime() - now.getTime()).toBe(24 * 3600 * 1000);
  });

  it('chỉ dùng được đúng mục đích, một lần và còn hạn', () => {
    const stored = {
      purpose: 'VERIFY_EMAIL' as const,
      usedAt: null,
      expiresAt: new Date(now.getTime() + 1000),
    };

    expect(isUsable(stored, 'VERIFY_EMAIL', now)).toBe(true);
    expect(isUsable(stored, 'RESET_PASSWORD', now)).toBe(false);
    expect(isUsable({ ...stored, usedAt: now }, 'VERIFY_EMAIL', now)).toBe(
      false,
    );
    expect(isUsable({ ...stored, expiresAt: now }, 'VERIFY_EMAIL', now)).toBe(
      false,
    );
  });
});
