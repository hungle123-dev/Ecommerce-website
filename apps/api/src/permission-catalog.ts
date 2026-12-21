import { IDENTITY_PERMISSIONS } from './modules/identity/application/permissions.js';

/**
 * Mọi mã quyền do các module khai trong code. Seed vai trò đọc danh sách này để tạo bảng `permissions`.
 * Module mới có quyền thì nối thêm vào đây. Import thẳng file `permissions.ts` chứ không qua `index.ts`,
 * để seed chạy được mà không nạp NestJS.
 */
export const MODULE_PERMISSIONS: readonly string[] =
  Object.values(IDENTITY_PERMISSIONS);
