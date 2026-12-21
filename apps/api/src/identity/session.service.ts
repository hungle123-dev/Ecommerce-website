import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';

export const SESSION_COOKIE = 'sid';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

const sessionKey = (id: string) => `session:${id}`;
const accountKey = (accountId: string) => `account-sessions:${accountId}`;
/** Redis chỉ giữ bản băm, nên lộ Redis không đủ để dùng phiên của người khác. */
const idOf = (token: string) =>
  createHash('sha256').update(token).digest('hex');

@Injectable()
export class SessionService {
  constructor(private readonly redis: RedisService) {}

  /** Mỗi lần đăng nhập là một phiên mới với token mới. */
  async create(accountId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    const id = idOf(token);
    await this.redis.run((client) =>
      client
        .multi()
        .set(sessionKey(id), accountId, { EX: SESSION_TTL_SECONDS })
        .sAdd(accountKey(accountId), id)
        .expire(accountKey(accountId), SESSION_TTL_SECONDS)
        .exec(),
    );
    return token;
  }

  /** Trả ID tài khoản của phiên, hoặc null nếu token sai, hết hạn hay đã bị thu hồi. */
  find(token: string): Promise<string | null> {
    return this.redis.run((client) => client.get(sessionKey(idOf(token))));
  }

  async destroy(token: string): Promise<void> {
    const id = idOf(token);
    await this.redis.run(async (client) => {
      const accountId = await client.getDel(sessionKey(id));
      if (accountId) await client.sRem(accountKey(accountId), id);
    });
  }

  /** Thu hồi mọi phiên của một tài khoản, dùng khi khóa tài khoản hoặc đổi mật khẩu. */
  async destroyAll(accountId: string): Promise<void> {
    await this.redis.run(async (client) => {
      const ids = await client.sMembers(accountKey(accountId));
      if (ids.length > 0) await client.del(ids.map(sessionKey));
      await client.del(accountKey(accountId));
    });
  }
}
