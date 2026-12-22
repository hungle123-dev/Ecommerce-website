// Hằng số và hàm thuần dùng cả hai phía. Không chứa env, Prisma hay NestJS.

/** Mã quyền theo ma trận ở chương 08. Mặc định từ chối quyền chưa gán. */
export const PERMISSIONS = {
  CATALOG_WRITE: 'catalog.write',
  INVENTORY_WRITE: 'inventory.write',
  ORDERS_READ: 'orders.read',
  ORDERS_PROCESS: 'orders.process',
  ACCOUNTS_MANAGE: 'accounts.manage',
  AUDIT_READ: 'audit.read',
} as const
export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128
export const EMAIL_MAX_LENGTH = 254
export const FULL_NAME_MAX_LENGTH = 100
export const STREET_LINE_MAX_LENGTH = 255
export const MAX_ADDRESSES_PER_ACCOUNT = 10
/** Số điện thoại Việt Nam 10 chữ số, bắt đầu bằng 0 */
export const PHONE_PATTERN = /^0\d{9}$/

/** BR-I02: bỏ khoảng trắng thừa và đưa về chữ thường trước khi tìm hoặc tạo tài khoản */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/** Nhóm màu dùng cho bộ lọc, giá trị lưu trong colorways.color_family */
export const COLOR_FAMILIES = [
  'black',
  'white',
  'grey',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'brown',
  'beige',
  'multi',
] as const
export type ColorFamily = (typeof COLOR_FAMILIES)[number]

export const PRODUCT_GENDERS = ['MEN', 'WOMEN', 'UNISEX'] as const
export const PRODUCT_STATUSES = ['DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]
export const MAX_PRICE_VND = 1_000_000_000
