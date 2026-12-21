import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  LOG_FORMAT: z.enum(['text', 'json']).default('text'),
  API_DOCS: z.stringbool().default(false),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  REDIS_URL: z.url({ protocol: /^redis$/ }),
  SMTP_URL: z.url({ protocol: /^smtp$/ }),
  MAIL_FROM: z.string().default('StrideShop <no-reply@strideshop.local>'),
  /** Địa chỉ trang web, dùng cho liên kết trong email và kiểm tra nguồn request. */
  WEB_ORIGIN: z.url().default('http://localhost:3000'),
  /** Bật khi chạy sau HTTPS, để cookie phiên chỉ gửi qua kết nối an toàn. */
  COOKIE_SECURE: z.stringbool().default(false),
});

export type Env = z.infer<typeof envSchema>;

/** Dừng ứng dụng ngay lúc khởi động nếu cấu hình sai. Lỗi chỉ nêu tên biến, không in giá trị. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const names = [
      ...new Set(result.error.issues.map((issue) => issue.path.join('.'))),
    ];
    throw new Error(`Biến môi trường không hợp lệ: ${names.join(', ')}`);
  }
  return result.data;
}
