export interface RateLimitRule {
  key: string;
  max: number;
  windowSeconds: number;
}

/** Cổng ra: giới hạn tần suất. Ném lỗi 429 khi vượt. Cài đặt: infrastructure/adapter/rate-limit-redis.adapter.ts. */
export interface RateLimitPort {
  hit(rule: RateLimitRule): Promise<void>;
}

export const RATE_LIMIT_PORT = Symbol('RateLimitPort');
