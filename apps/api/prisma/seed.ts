import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedDatabase } from './seed-data.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Thiếu biến môi trường DATABASE_URL');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  await seedDatabase(prisma);
  console.log('Đã nạp dữ liệu mẫu.');
} finally {
  await prisma.$disconnect();
}
