import type { Prisma } from '../../src/generated/prisma/client.js';

const CATEGORIES = [
  { slug: 'shoes', name: 'Giày' },
  { slug: 'running', name: 'Running', parentSlug: 'shoes' },
  { slug: 'apparel', name: 'Quần áo' },
  { slug: 'accessories', name: 'Phụ kiện' },
];

export async function seedCategories(tx: Prisma.TransactionClient) {
  const ids = new Map<string, string>();

  for (const [displayOrder, category] of CATEGORIES.entries()) {
    const { slug, name, parentSlug } = category;
    const parentId = parentSlug ? ids.get(parentSlug)! : null;

    const saved =
      (await tx.category.findFirst({ where: { slug, parentId } })) ??
      (await tx.category.create({
        data: { slug, name, parentId, displayOrder },
      }));
    ids.set(slug, saved.id);
  }

  return ids;
}
