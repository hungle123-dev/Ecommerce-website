import type { PrismaClient } from '../src/generated/prisma/client.js';

const SEED_REF = 'seed:initial';

interface SeedColorway {
  slug: string;
  colorName: string;
  colorFamily: string;
  priceVnd: number;
  /** Mã SKU, cỡ, thứ tự cỡ, tồn ban đầu. */
  skus: [code: string, size: string, sort: number, onHand: number][];
}

interface SeedProduct {
  name: string;
  description: string;
  category: [root: string, child?: string];
  colorways: SeedColorway[];
}

const CATEGORIES = [
  {
    slug: 'shoes',
    name: 'Giày',
    children: [{ slug: 'running', name: 'Running' }],
  },
  { slug: 'apparel', name: 'Quần áo', children: [] },
  { slug: 'accessories', name: 'Phụ kiện', children: [] },
];

/** Bộ dữ liệu học ở chương 01: Đen 42 hết, Trắng 42 còn 10, Đỏ 42 còn 1. */
const PRODUCTS: SeedProduct[] = [
  {
    name: 'Velocity 01',
    description: 'Giày chạy bộ hằng ngày.',
    category: ['shoes', 'running'],
    colorways: [
      {
        slug: 'velocity-01-black',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 2_000_000,
        skus: [
          ['V01-BLK-40', '40', 40, 5],
          ['V01-BLK-41', '41', 41, 5],
          ['V01-BLK-42', '42', 42, 0],
        ],
      },
      {
        slug: 'velocity-01-white',
        colorName: 'Trắng',
        colorFamily: 'white',
        priceVnd: 2_000_000,
        skus: [
          ['V01-WHT-40', '40', 40, 5],
          ['V01-WHT-41', '41', 41, 5],
          ['V01-WHT-42', '42', 42, 10],
        ],
      },
      {
        slug: 'velocity-01-red',
        colorName: 'Đỏ',
        colorFamily: 'red',
        priceVnd: 2_200_000,
        skus: [
          ['V01-RED-40', '40', 40, 5],
          ['V01-RED-41', '41', 41, 5],
          ['V01-RED-42', '42', 42, 1],
        ],
      },
    ],
  },
  {
    name: 'Training Tee',
    description: 'Áo tập nhẹ, nhanh khô.',
    category: ['apparel'],
    colorways: [
      {
        slug: 'training-tee-black',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 500_000,
        skus: [['TEE-BLK-M', 'M', 20, 20]],
      },
    ],
  },
  {
    name: 'Stride Cap',
    description: 'Mũ lưỡi trai một cỡ.',
    category: ['accessories'],
    colorways: [
      {
        slug: 'stride-cap-black',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 300_000,
        skus: [['CAP-BLK-ONE', 'ONE', 0, 20]],
      },
    ],
  },
];

/**
 * Chỉ thêm phần còn thiếu, không ghi đè dữ liệu đã có. Nhờ vậy chạy lại không
 * trả lại hàng đã bán và không mất giá đã sửa. Hàng seed ở trạng thái DRAFT vì
 * chưa có ảnh đại diện (M14).
 */
export async function seedDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction(
    async (tx) => {
      const categoryIds = new Map<string, string>();

      const ensureCategory = async (
        slug: string,
        name: string,
        displayOrder: number,
        parentId: string | null,
      ) => {
        const found = await tx.category.findFirst({
          where: { slug, parentId },
        });
        return (
          found ??
          (await tx.category.create({
            data: { slug, name, displayOrder, parentId },
          }))
        );
      };

      for (const [index, root] of CATEGORIES.entries()) {
        const parent = await ensureCategory(root.slug, root.name, index, null);
        categoryIds.set(root.slug, parent.id);
        for (const [childIndex, child] of root.children.entries()) {
          const node = await ensureCategory(
            child.slug,
            child.name,
            childIndex,
            parent.id,
          );
          categoryIds.set(`${root.slug}/${child.slug}`, node.id);
        }
      }

      for (const item of PRODUCTS) {
        // Tên mẫu không duy nhất, nên nhận ra mẫu đã seed qua slug của màu.
        const existing = await tx.colorway.findFirst({
          where: { slug: { in: item.colorways.map((c) => c.slug) } },
        });
        const productId =
          existing?.productId ??
          (
            await tx.product.create({
              data: {
                name: item.name,
                description: item.description,
                categoryId: categoryIds.get(item.category.join('/')),
              },
            })
          ).id;

        for (const { skus, ...color } of item.colorways) {
          const colorway = await tx.colorway.upsert({
            where: { slug: color.slug },
            create: { ...color, productId },
            update: {},
          });

          for (const [code, sizeCode, sizeSort, onHand] of skus) {
            if (await tx.sku.findUnique({ where: { code } })) continue;
            await tx.sku.create({
              data: {
                colorwayId: colorway.id,
                code,
                sizeCode,
                sizeSort,
                stock: { create: { onHand } },
                movements:
                  onHand === 0
                    ? undefined
                    : {
                        create: {
                          deltaOnHand: onHand,
                          reason: 'RECEIPT',
                          actor: 'seed',
                          operationRef: SEED_REF,
                        },
                      },
              },
            });
          }
        }
      }
    },
    { maxWait: 5_000, timeout: 30_000 },
  );
}
