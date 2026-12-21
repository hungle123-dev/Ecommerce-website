import type { Prisma } from '../../src/generated/prisma/client.js';
import { IDENTITY_PERMISSIONS } from '../../src/modules/identity/application/permissions.js';
import { MODULE_PERMISSIONS } from '../../src/permission-catalog.js';

/** Quyền theo ma trận ở chương 08. Khách hàng không có vai trò. */
const ROLES = {
  ADMIN: {
    name: 'Quản trị viên',
    permissions: [
      'catalog.write',
      'stock.write',
      'order.read',
      'order.process',
      'order.pack',
      'order.ship',
      'cod.collect',
      'order.cancel',
      'return.decide',
      'return.inspect',
      'refund.approve',
      'promotion.manage',
      'review.moderate',
      'report.read',
      IDENTITY_PERMISSIONS.accountManage,
      'audit.read',
    ],
  },
  CATALOG: { name: 'Nhân viên catalog', permissions: ['catalog.write'] },
  WAREHOUSE: {
    name: 'Nhân viên kho',
    permissions: ['stock.write', 'order.pack', 'order.ship', 'return.inspect'],
  },
  ORDER_STAFF: {
    name: 'Nhân viên đơn',
    permissions: [
      'order.read',
      'order.process',
      'order.ship',
      'cod.collect',
      'order.cancel',
      'return.decide',
    ],
  },
};

export async function seedRoles(tx: Prisma.TransactionClient) {
  const allPermissions = new Set([
    ...MODULE_PERMISSIONS,
    ...Object.values(ROLES).flatMap((role) => role.permissions),
  ]);
  await tx.permission.createMany({
    data: [...allPermissions].map((code) => ({ code })),
    skipDuplicates: true,
  });

  for (const [code, { name, permissions }] of Object.entries(ROLES)) {
    const role = await tx.role.upsert({
      where: { code },
      create: { code, name },
      update: { name },
    });
    await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
    await tx.rolePermission.createMany({
      data: permissions.map((permissionCode) => ({
        roleId: role.id,
        permissionCode,
      })),
    });
  }
}
