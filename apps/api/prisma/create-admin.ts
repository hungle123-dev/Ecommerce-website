import { hash } from '@node-rs/argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  throw new Error('Cần đặt DATABASE_URL, ADMIN_EMAIL và ADMIN_PASSWORD');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: DATABASE_URL }),
});

try {
  const role = await prisma.role.findUniqueOrThrow({
    where: { code: 'ADMIN' },
  });
  const emailNormalized = ADMIN_EMAIL.trim().toLowerCase();

  // Chỉ tạo khi chưa có, để chạy lại không đổi mật khẩu đang dùng.
  const existing = await prisma.account.findUnique({
    where: { emailNormalized },
    select: { id: true },
  });
  if (existing) {
    console.log('Quản trị viên đã tồn tại.');
  } else {
    await prisma.account.create({
      data: {
        emailNormalized,
        passwordHash: await hash(ADMIN_PASSWORD),
        emailVerifiedAt: new Date(),
        roleId: role.id,
        profile: { create: { fullName: 'Quản trị viên' } },
      },
    });
    console.log('Đã tạo quản trị viên.');
  }
} finally {
  await prisma.$disconnect();
}
