import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedCategories } from './seeds/categories.seed.js';
import { seedRoles } from './seeds/roles.seed.js';
import { seedInventory } from './seeds/inventory.seed.js';
import { seedProducts } from './seeds/products.seed.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('Thiếu biến môi trường DATABASE_URL');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  await prisma.$transaction(
    async (tx) => {
      await seedRoles(tx);
      const categoryIds = await seedCategories(tx);
      await seedProducts(tx, categoryIds);
      await seedInventory(tx);
    },
    { timeout: 30_000 },
  );
  console.log('Đã nạp dữ liệu mẫu.');
} finally {
  await prisma.$disconnect();
}
