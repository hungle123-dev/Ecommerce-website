import type { UserRole } from '@repo/shared'
export const roles: Record<UserRole, string> = {
  ADMIN: 'Quản trị viên',
  EDITOR: 'Biên tập viên',
  MEMBER: 'Thành viên',
}
export const statuses = ['Tất cả', 'Hoạt động', 'Tạm ngưng'] as const
export const pageSize = 6
