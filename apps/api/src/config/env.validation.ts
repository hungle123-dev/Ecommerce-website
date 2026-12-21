import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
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
