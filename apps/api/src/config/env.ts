import 'dotenv/config'

import { z } from 'zod'

const origins = z
  .string()
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.url()).min(1))

export const env = z
  .object({
    DATABASE_URL: z.url().refine((value) => /^postgres(ql)?:/.test(value)),
    PORT: z.coerce.number().int().min(1).max(65535).default(3101),
    REDIS_URL: z
      .url()
      .refine((value) => /^rediss?:/.test(value))
      .default('redis://127.0.0.1:6390'),
    // Bỏ trống thì không gửi mail thật, chỉ ghi log (dùng khi chưa có Mailpit)
    SMTP_URL: z
      .url()
      .refine((value) => /^smtps?:/.test(value))
      .optional(),
    MAIL_FROM: z.string().min(3).default('StrideShop <no-reply@strideshop.local>'),
    // Địa chỉ web dùng để dựng liên kết trong email
    WEB_URL: z.url().default('http://127.0.0.1:3100'),
    // Origin được phép gửi request thay đổi dữ liệu (chặn CSRF)
    WEB_ORIGINS: origins.default(['http://127.0.0.1:3100', 'http://localhost:3100']),
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
  })
  .parse(process.env)
