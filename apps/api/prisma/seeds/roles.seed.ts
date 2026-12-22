import { PERMISSIONS } from '@repo/shared'

import { type SeedDb, stableId } from './ids'

export const roleId = (code: string) => stableId('role:' + code)

const descriptions: Record<string, string> = {
  [PERMISSIONS.CATALOG_WRITE]: 'Sửa danh mục, sản phẩm, giá, ảnh và xuất bản',
  [PERMISSIONS.INVENTORY_WRITE]: 'Nhập và điều chỉnh tồn kho',
  [PERMISSIONS.ORDERS_READ]: 'Xem đơn hàng',
  [PERMISSIONS.ORDERS_PROCESS]: 'Nhận xử lý, giao và hủy đơn',
  [PERMISSIONS.ACCOUNTS_MANAGE]: 'Phân quyền, khóa và mở tài khoản',
  [PERMISSIONS.AUDIT_READ]: 'Xem toàn bộ nhật ký thao tác',
}

// Vai trò ban đầu theo ma trận quyền ở chương 08. Khách hàng không có vai trò.
const roles: { code: string; name: string; permissions: string[] }[] = [
  { code: 'ADMIN', name: 'Quản trị', permissions: Object.values(PERMISSIONS) },
  { code: 'CATALOG', name: 'Catalog', permissions: [PERMISSIONS.CATALOG_WRITE] },
  {
    code: 'INVENTORY',
    name: 'Kho',
    permissions: [PERMISSIONS.INVENTORY_WRITE, PERMISSIONS.ORDERS_READ],
  },
  {
    code: 'ORDER_STAFF',
    name: 'Nhân viên đơn',
    permissions: [PERMISSIONS.ORDERS_READ, PERMISSIONS.ORDERS_PROCESS],
  },
]

export async function seedRoles(db: SeedDb) {
  const permissions = await db.permission.createMany({
    skipDuplicates: true,
    data: Object.values(PERMISSIONS).map((code) => ({ code, description: descriptions[code] })),
  })
  const created = await db.role.createMany({
    skipDuplicates: true,
    data: roles.map(({ code, name }) => ({ id: roleId(code), code, name })),
  })
  const links = await db.rolePermission.createMany({
    skipDuplicates: true,
    data: roles.flatMap(({ code, permissions }) =>
      permissions.map((permissionCode) => ({ roleId: roleId(code), permissionCode })),
    ),
  })
  console.log(
    'Added ' +
      permissions.count +
      ' permissions, ' +
      created.count +
      ' roles, ' +
      links.count +
      ' grants',
  )
}
