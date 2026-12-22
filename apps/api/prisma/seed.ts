import 'dotenv/config'

import { PrismaPg } from '@prisma/adapter-pg'

import { PrismaClient } from '../src/generated/prisma/client'
import { seedCategories } from './seeds/categories.seed'
import { seedCollections } from './seeds/collections.seed'
import { seedInventory } from './seeds/inventory.seed'
import { seedProducts } from './seeds/products.seed'
import { seedRoles } from './seeds/roles.seed'
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
})
async function seed() {
  await seedRoles(db)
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
