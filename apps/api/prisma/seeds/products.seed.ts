import type { Prisma } from '../../src/generated/prisma/client.js';

const SHOE_SIZES = ['40', '41', '42'];

/** Bộ dữ liệu học ở chương 01. Hàng ở trạng thái DRAFT vì chưa có ảnh đại diện. */
const PRODUCTS = [
  {
    name: 'Velocity 01',
    description: 'Giày chạy bộ hằng ngày.',
    category: 'running',
    sizes: SHOE_SIZES,
    colorways: [
      {
        slug: 'velocity-01-black',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 2_000_000,
        skuPrefix: 'V01-BLK',
      },
      {
        slug: 'velocity-01-white',
        colorName: 'Trắng',
        colorFamily: 'white',
        priceVnd: 2_000_000,
        skuPrefix: 'V01-WHT',
      },
      {
        slug: 'velocity-01-red',
        colorName: 'Đỏ',
        colorFamily: 'red',
        priceVnd: 2_200_000,
        skuPrefix: 'V01-RED',
      },
    ],
  },
  {
    name: 'Training Tee',
    description: 'Áo tập nhẹ, nhanh khô.',
    category: 'apparel',
    sizes: ['M'],
    colorways: [
      {
        slug: 'training-tee-black',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 500_000,
        skuPrefix: 'TEE-BLK',
      },
    ],
  },
  {
    name: 'Stride Cap',
    description: 'Mũ lưỡi trai một cỡ.',
    category: 'accessories',
    sizes: ['ONE'],
    colorways: [
      {
        slug: 'stride-cap-black',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 300_000,
        skuPrefix: 'CAP-BLK',
      },
    ],
  },
];

export async function seedProducts(
  tx: Prisma.TransactionClient,
  categoryIds: Map<string, string>,
) {
  for (const { category, sizes, colorways, ...product } of PRODUCTS) {
    // Tên mẫu không duy nhất nên nhận ra mẫu đã có qua slug của màu.
    const existing = await tx.colorway.findFirst({
      where: { slug: { in: colorways.map((color) => color.slug) } },
    });
    if (existing) continue;

    await tx.product.create({
      data: {
        ...product,
        categoryId: categoryIds.get(category),
        colorways: {
          create: colorways.map(({ skuPrefix, ...color }) => ({
            ...color,
            skus: {
              create: sizes.map((sizeCode, sizeSort) => ({
                code: `${skuPrefix}-${sizeCode}`,
                sizeCode,
                sizeSort,
              })),
            },
          })),
        },
      },
    });
  }
}
