import { categoryId } from './categories.seed'
import { collectionId } from './collections.seed'
import { type SeedDb, stableId } from './ids'

const publishedAt = new Date(Date.UTC(2025, 10, 1))

interface SeedSku {
  code: string
  sizeCode: string
  sizeSort: number
  stock: number
}
interface SeedColorway {
  slug: string
  colorName: string
  colorFamily: string
  priceVnd: number
  compareAtVnd?: number
  skus: SeedSku[]
}
interface SeedProduct {
  key: string
  name: string
  description: string
  gender: 'MEN' | 'WOMEN' | 'UNISEX'
  category: string
  collections: string[]
  colorways: SeedColorway[]
}

const shoeSizes = (prefix: string, stock: [number, number, number]): SeedSku[] =>
  [40, 41, 42].map((size, i) => ({
    code: `${prefix}-${size}`,
    sizeCode: String(size),
    sizeSort: size,
    stock: stock[i],
  }))

// Bộ dữ liệu mẫu ở chương 01: Đen 42 hết, Trắng 42 còn 10, Đỏ 42 còn 1
export const catalog: SeedProduct[] = [
  {
    key: 'velocity-01',
    name: 'Velocity 01',
    description: 'Giày chạy bộ đệm nhẹ, đế bám tốt cho cả đường phố lẫn đường chạy.',
    gender: 'UNISEX',
    category: 'giay/running',
    collections: ['moi-ve', 'chay-bo'],
    colorways: [
      {
        slug: 'velocity-01-den',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 2_000_000,
        skus: shoeSizes('V01-BLK', [5, 8, 0]),
      },
      {
        slug: 'velocity-01-trang',
        colorName: 'Trắng',
        colorFamily: 'white',
        priceVnd: 2_000_000,
        compareAtVnd: 2_400_000,
        skus: shoeSizes('V01-WHT', [12, 7, 10]),
      },
      {
        slug: 'velocity-01-do',
        colorName: 'Đỏ',
        colorFamily: 'red',
        priceVnd: 2_200_000,
        skus: shoeSizes('V01-RED', [3, 4, 1]),
      },
    ],
  },
  {
    key: 'training-tee',
    name: 'Training Tee',
    description: 'Áo tập thoáng khí, thấm hút mồ hôi nhanh.',
    gender: 'UNISEX',
    category: 'thoi-trang',
    collections: ['tap-luyen'],
    colorways: [
      {
        slug: 'training-tee-den',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 500_000,
        skus: [{ code: 'TEE-BLK-M', sizeCode: 'M', sizeSort: 2, stock: 25 }],
      },
    ],
  },
  {
    key: 'stride-cap',
    name: 'Stride Cap',
    description: 'Mũ lưỡi trai nhẹ, khóa điều chỉnh phía sau.',
    gender: 'UNISEX',
    category: 'phu-kien',
    collections: ['tap-luyen'],
    colorways: [
      {
        slug: 'stride-cap-den',
        colorName: 'Đen',
        colorFamily: 'black',
        priceVnd: 250_000,
        skus: [{ code: 'CAP-BLK-ONE', sizeCode: 'ONE', sizeSort: 0, stock: 40 }],
      },
    ],
  },
]

export const productId = (key: string) => stableId('product:' + key)
export const colorwayId = (slug: string) => stableId('colorway:' + slug)
export const skuId = (code: string) => stableId('sku:' + code)

export async function seedProducts(db: SeedDb) {
  const products = await db.product.createMany({
    skipDuplicates: true,
    data: catalog.map((p) => ({
      id: productId(p.key),
      categoryId: categoryId(p.category),
      name: p.name,
      description: p.description,
      gender: p.gender,
      status: 'PUBLISHED' as const,
    })),
  })
  await db.productCollection.createMany({
    skipDuplicates: true,
    data: catalog.flatMap((p) =>
      p.collections.map((slug) => ({
        collectionId: collectionId(slug),
        productId: productId(p.key),
      })),
    ),
  })
  const colorways = await db.colorway.createMany({
    skipDuplicates: true,
    data: catalog.flatMap((p) =>
      p.colorways.map((c) => ({
        id: colorwayId(c.slug),
        productId: productId(p.key),
        slug: c.slug,
        colorName: c.colorName,
        colorFamily: c.colorFamily,
        priceVnd: c.priceVnd,
        compareAtVnd: c.compareAtVnd ?? null,
        status: 'PUBLISHED' as const,
        publishedAt,
      })),
    ),
  })
  const skus = await db.sku.createMany({
    skipDuplicates: true,
    data: catalog.flatMap((p) =>
      p.colorways.flatMap((c) =>
        c.skus.map((s) => ({
          id: skuId(s.code),
          colorwayId: colorwayId(c.slug),
          code: s.code,
          sizeCode: s.sizeCode,
          sizeSort: s.sizeSort,
        })),
      ),
    ),
  })
  console.log(`Added ${products.count} products, ${colorways.count} colorways, ${skus.count} skus`)
}
