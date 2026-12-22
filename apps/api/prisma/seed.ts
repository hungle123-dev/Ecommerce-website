import 'dotenv/config'

import { PrismaPg } from '@prisma/adapter-pg'

import { PrismaClient, type Role } from '../src/generated/prisma/client'
import { seedCategories } from './seeds/categories.seed'
import { seedCollections } from './seeds/collections.seed'
import { seedInventory } from './seeds/inventory.seed'
import { seedProducts } from './seeds/products.seed'
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
})
const people: [string, string, Role, boolean][] = [
  ['Nguyễn Minh Anh', 'minhanh', 'ADMIN', true],
  ['Trần Hoàng Nam', 'hoangnam', 'EDITOR', true],
  ['Lê Thu Hà', 'thuha', 'MEMBER', true],
  ['Phạm Đức Huy', 'duchuy', 'MEMBER', false],
  ['Vũ Khánh Linh', 'khanhlinh', 'EDITOR', true],
  ['Đặng Quang Minh', 'quangminh', 'MEMBER', true],
  ['Bùi Ngọc Mai', 'ngocmai', 'ADMIN', true],
  ['Đỗ Anh Tuấn', 'anhtuan', 'MEMBER', false],
  ['Hồ Bảo Ngọc', 'baongoc', 'EDITOR', true],
  ['Mai Quốc Bảo', 'quocbao', 'MEMBER', true],
  ['Phan Thùy Trang', 'thuytrang', 'MEMBER', true],
  ['Trịnh Nhật Long', 'nhatlong', 'MEMBER', true],
]
async function seedUsers() {
  const result = await db.user.createMany({
    skipDuplicates: true,
    data: people.map(([name, handle, role, active], i) => ({
      name,
      email: handle + '@example.com',
      role,
      active,
      createdAt: new Date(Date.UTC(2025, 10, 20 - i * 3)),
    })),
  })
  console.log('Added ' + result.count + ' demo users')
}
async function seed() {
  await seedUsers()
  await seedCategories(db)
  await seedCollections(db)
  await seedProducts(db)
  await seedInventory(db)
}
void seed()
  .catch((error: unknown) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
