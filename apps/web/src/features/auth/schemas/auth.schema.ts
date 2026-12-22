import { EMAIL_MAX_LENGTH, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@repo/shared'
import { z } from 'zod'

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX_LENGTH)
  .pipe(z.email({ message: 'Email không hợp lệ.' }))

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { message: 'Nhập mật khẩu.' }).max(PASSWORD_MAX_LENGTH),
})

export const registerSchema = z
  .object({
    email,
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, { message: `Mật khẩu cần ít nhất ${PASSWORD_MIN_LENGTH} ký tự.` })
      .max(PASSWORD_MAX_LENGTH, { message: 'Mật khẩu quá dài.' }),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    path: ['confirm'],
    message: 'Mật khẩu nhập lại không khớp.',
  })

/** Lỗi đầu tiên của mỗi trường, để hiện cạnh ô nhập */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) fields[String(issue.path[0])] ??= issue.message
  return fields
}
