import { EMAIL_MAX_LENGTH, NAME_MAX_LENGTH, NAME_MIN_LENGTH, USER_ROLES } from '@repo/shared'
import { z } from 'zod'
export const userSchema = z.object({
  name: z
    .string()
    .trim()
    .min(NAME_MIN_LENGTH, 'Tên cần ít nhất 2 ký tự')
    .max(NAME_MAX_LENGTH, 'Tên quá dài'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email('Địa chỉ email không hợp lệ').max(EMAIL_MAX_LENGTH, 'Email quá dài')),
  role: z.enum(USER_ROLES),
  active: z.boolean(),
})
