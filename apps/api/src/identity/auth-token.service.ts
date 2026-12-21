import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { AuthTokenPurpose, Prisma } from '../generated/prisma/client.js';

const TTL_MS: Record<AuthTokenPurpose, number> = {
  VERIFY_EMAIL: 24 * 60 * 60 * 1000,
  RESET_PASSWORD: 60 * 60 * 1000,
};

const hashOf = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/** Token dùng một lần gửi qua email. Database chỉ giữ bản băm. */
@Injectable()
export class AuthTokenService {
  /** Phát token mới và vô hiệu các token cùng loại chưa dùng của tài khoản. */
  async issue(
    tx: Prisma.TransactionClient,
    accountId: string,
    purpose: AuthTokenPurpose,
  ): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await tx.authToken.deleteMany({
      where: { accountId, purpose, usedAt: null },
    });
    await tx.authToken.create({
      data: {
        accountId,
        purpose,
        tokenHash: hashOf(token),
        expiresAt: new Date(Date.now() + TTL_MS[purpose]),
      },
    });
    return token;
  }

  /**
   * Đánh dấu đã dùng và trả ID tài khoản. Chỉ một yêu cầu thắng khi hai yêu cầu dùng cùng token.
   * Trả null khi token sai, đã dùng hoặc hết hạn.
   */
  async consume(
    tx: Prisma.TransactionClient,
    token: string,
    purpose: AuthTokenPurpose,
  ): Promise<string | null> {
    const now = new Date();
    const found = await tx.authToken.findUnique({
      where: { tokenHash: hashOf(token) },
    });
    if (
      !found ||
      found.purpose !== purpose ||
      found.usedAt ||
      found.expiresAt <= now
    ) {
      return null;
    }
    const { count } = await tx.authToken.updateMany({
      where: { id: found.id, usedAt: null },
      data: { usedAt: now },
    });
    return count === 1 ? found.accountId : null;
  }
}
