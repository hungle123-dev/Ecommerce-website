import { FULL_NAME_MAX_LENGTH, PHONE_PATTERN, STREET_LINE_MAX_LENGTH } from '@repo/shared'
import { z } from 'zod'

const fullName = z
  .string()
  .trim()
  .min(1, { message: 'Nhập họ tên.' })
  .max(FULL_NAME_MAX_LENGTH, { message: 'Họ tên tối đa 100 ký tự.' })
const phone = z
  .string()
  .trim()
  .regex(PHONE_PATTERN, { message: 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.' })
const code = (label: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{1,10}$/, { message: label + ' chỉ gồm chữ số.' })

export const profileSchema = z.object({
  fullName,
  phone: z.union([z.literal(''), phone]).transform((value) => value || undefined),
})

export const addressSchema = z.object({
  fullName,
  phone,
  provinceCode: code('Mã tỉnh'),
  wardCode: code('Mã phường, xã'),
  streetLine: z
    .string()
    .trim()
    .min(1, { message: 'Nhập số nhà, tên đường.' })
    .max(STREET_LINE_MAX_LENGTH, { message: 'Địa chỉ tối đa 255 ký tự.' }),
  isDefault: z.boolean(),
})

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) fields[String(issue.path[0])] ??= issue.message
  return fields
}
