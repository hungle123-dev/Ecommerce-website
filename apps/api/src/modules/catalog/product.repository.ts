import { Injectable } from '@nestjs/common'

import { Prisma } from '../../generated/prisma/client'
import { PrismaService } from '../../infrastructure/database/prisma.service'

export type Tx = Prisma.TransactionClient

const skuSelect = { id: true, code: true, sizeCode: true, sizeSort: true, active: true } as const
const colorwaySelect = {
  id: true,
  productId: true,
  slug: true,
  colorName: true,
  colorFamily: true,
  priceVnd: true,
  compareAtVnd: true,
  status: true,
  displayOrder: true,
  version: true,
  skus: { select: skuSelect, orderBy: [{ sizeSort: 'asc' }, { code: 'asc' }] },
} satisfies Prisma.ColorwaySelect
const productSelect = {
  id: true,
  name: true,
  description: true,
  gender: true,
  status: true,
  categoryId: true,
  version: true,
  colorways: { select: colorwaySelect, orderBy: [{ displayOrder: 'asc' }, { createdAt: 'asc' }] },
} satisfies Prisma.ProductSelect

export type ProductRow = Prisma.ProductGetPayload<{ select: typeof productSelect }>
export type ColorwayRow = Prisma.ColorwayGetPayload<{ select: typeof colorwaySelect }>
export type SkuRow = Prisma.SkuGetPayload<{ select: typeof skuSelect }>

/** Lỗi unique của Prisma, trả tên ràng buộc để service đổi thành mã lỗi nghiệp vụ */
export class UniqueViolation {
  constructor(readonly target: string) {}
}

async function unique<T>(work: () => Promise<T>): Promise<T | UniqueViolation> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const meta = error.meta as { target?: unknown; constraint?: { fields?: unknown } } | undefined
      return new UniqueViolation(JSON.stringify(meta ?? {}))
    }
    throw error
  }
}

@Injectable()
export class ProductRepository {
  constructor(private readonly db: PrismaService) {}

  transaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.$transaction(work)
  }

  async list(filter: { q?: string; status?: ProductRow['status']; skip: number; take: number }) {
    const where: Prisma.ProductWhereInput = {
      status: filter.status,
      name: filter.q ? { contains: filter.q, mode: 'insensitive' } : undefined,
    }
    const [items, total] = await this.db.$transaction([
      this.db.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          status: true,
          categoryId: true,
          version: true,
          updatedAt: true,
          category: { select: { name: true } },
          _count: { select: { colorways: true } },
        },
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        skip: filter.skip,
        take: filter.take,
      }),
      this.db.product.count({ where }),
    ])
    return { items, total }
  }

  findProduct(id: string, tx: Tx = this.db): Promise<ProductRow | null> {
    return tx.product.findUnique({ where: { id }, select: productSelect })
  }

  findColorway(id: string, tx: Tx = this.db): Promise<ColorwayRow | null> {
    return tx.colorway.findUnique({ where: { id }, select: colorwaySelect })
  }

  findSku(id: string, tx: Tx = this.db) {
    return tx.sku.findUnique({
      where: { id },
      select: { ...skuSelect, colorwayId: true, colorway: { select: { productId: true } } },
    })
  }

  categoryExists(id: string, tx: Tx = this.db) {
    return tx.category.count({ where: { id } }).then((count) => count > 0)
  }

  async createProduct(
    tx: Tx,
    data: {
      name: string
      description: string
      gender: ProductRow['gender']
      categoryId: string | null
    },
  ): Promise<string> {
    const { id } = await tx.product.create({ data, select: { id: true } })
    return id
  }

  /** Ghi khi phiên bản còn đúng và tăng phiên bản. false khi đã có người sửa trước. */
  async updateProduct(
    tx: Tx,
    id: string,
    expectedVersion: number,
    data: Prisma.ProductUncheckedUpdateManyInput,
  ): Promise<boolean> {
    const { count } = await tx.product.updateMany({
      where: { id, version: expectedVersion },
      data: { ...data, version: { increment: 1 } },
    })
    return count > 0
  }

  /** Đổi sản phẩm cha cũng tăng phiên bản sản phẩm, để tab đang mở biết có thay đổi */
  async touchProduct(tx: Tx, id: string): Promise<void> {
    await tx.product.update({ where: { id }, data: { version: { increment: 1 } } })
  }

  async nextColorwayOrder(tx: Tx, productId: string): Promise<number> {
    const { _max } = await tx.colorway.aggregate({
      where: { productId },
      _max: { displayOrder: true },
    })
    return (_max.displayOrder ?? -1) + 1
  }

  createColorway(tx: Tx, data: Prisma.ColorwayUncheckedCreateInput) {
    return unique(() => tx.colorway.create({ data, select: colorwaySelect }))
  }

  async updateColorway(
    tx: Tx,
    id: string,
    expectedVersion: number,
    data: Prisma.ColorwayUncheckedUpdateManyInput,
  ): Promise<boolean | UniqueViolation> {
    const result = await unique(() =>
      tx.colorway.updateMany({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      }),
    )
    return result instanceof UniqueViolation ? result : result.count > 0
  }

  createSku(tx: Tx, data: Prisma.SkuUncheckedCreateInput) {
    return unique(() => tx.sku.create({ data, select: skuSelect }))
  }

  updateSku(tx: Tx, id: string, data: { active?: boolean; sizeSort?: number }) {
    return tx.sku.update({ where: { id }, data, select: skuSelect })
  }

  /** Mã SKU từng tồn tại (kể cả đã ngừng bán) không được dùng lại (BR-P09) */
  skuCodeExists(code: string, tx: Tx = this.db) {
    return tx.sku.count({ where: { code } }).then((count) => count > 0)
  }
}
