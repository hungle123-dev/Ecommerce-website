import type { Problem } from '@repo/api-client'

export interface FormState {
  /** Thông báo chung cho cả form */
  message?: string
  /** Lỗi theo tên trường */
  fields?: Record<string, string>
  ok?: boolean
  /** Giá trị đã gửi (trừ mật khẩu) để điền lại, vì React xóa form sau mỗi action */
  values?: Record<string, string>
}

/** Lấy các trường văn bản đã gửi để điền lại khi lỗi, bỏ mật khẩu */
export function submittedValues(form: FormData, names: string[]): Record<string, string> {
  const values: Record<string, string> = {}
  for (const name of names) {
    const value = form.get(name)
    if (typeof value === 'string') values[name] = value
  }
  return values
}

/** Đổi Problem Details của API thành trạng thái form, ưu tiên lỗi theo trường */
export function problemToState(error: unknown, fallback: string): FormState {
  const problem = error as Partial<Problem> | undefined
  const fields: Record<string, string> = {}
  for (const item of problem?.errors ?? []) fields[item.field] ??= item.message
  if (Object.keys(fields).length > 0) return { fields }
  return { message: problem?.detail ?? fallback }
}

/** Chỉ cho chuyển hướng về đường dẫn nội bộ, chặn open redirect */
export function safeNextPath(value: unknown, fallback = '/account'): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
    ? value
    : fallback
}
