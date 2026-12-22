import { Injectable } from '@nestjs/common'

import { Prisma } from '../../generated/prisma/client'
import { PrismaService } from '../../infrastructure/database/prisma.service'

export type Tx = Prisma.TransactionClient

const categorySelect = {
  id: true,
  parentId: true,
  name: true,
  slug: true,
  visible: true,
  displayOrder: true,
  version: true,
} as const
export type CategoryRow = Prisma.CategoryGetPayload<{ select: typeof categorySelect }>

@Injectable()
export class CatalogRepository {
  constructor(private readonly db: PrismaService) {}

  /** Toàn bộ danh mục kể cả đang ẩn, việc cắt nhánh ẩn thuộc về service */
  listCategories(tx: Tx = this.db): Promise<CategoryRow[]> {
    return tx.category.findMany({
      select: categorySelect,
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
    })
  }

  /** Số sản phẩm theo danh mục chính */
  async productCounts(tx: Tx = this.db): Promise<Map<string, number>> {
    const rows = await tx.product.groupBy({
      by: ['categoryId'],
      _count: { _all: true },
      where: { categoryId: { not: null } },
    })
    return new Map(rows.map((row) => [row.categoryId as string, row._count._all]))
  }

  /**
   * Mọi thay đổi cấu trúc cây chạy tuần tự bằng một advisory lock, nên hai thao tác di chuyển
   * đồng thời không cùng lọt qua kiểm tra vòng lặp.
   */
  inTreeTransaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('category-tree', 0))`
      return work(tx)
    })
  }

  async nextDisplayOrder(tx: Tx, parentId: string | null): Promise<number> {
    const { _max } = await tx.category.aggregate({
      where: { parentId },
      _max: { displayOrder: true },
    })
    return (_max.displayOrder ?? -1) + 1
  }

  /** null khi slug trùng trong cùng cha */
  async create(
    tx: Tx,
    data: {
      parentId: string | null
      name: string
      slug: string
      visible: boolean
      displayOrder: number
    },
  ): Promise<CategoryRow | null> {
    return uniqueOrNull(() => tx.category.create({ data, select: categorySelect }))
  }

  /**
   * Ghi khi phiên bản còn đúng, tăng phiên bản. Trả 'STALE' nếu đã có người sửa trước,
   * 'SLUG_TAKEN' nếu slug trùng trong cha mới.
   */
  async update(
    tx: Tx,
    id: string,
    expectedVersion: number,
    data: {
      parentId?: string | null
      name?: string
      slug?: string
      visible?: boolean
      displayOrder?: number
    },
  ): Promise<CategoryRow | 'STALE' | 'SLUG_TAKEN'> {
    const result = await uniqueOrNull(() =>
      tx.category.updateMany({
        where: { id, version: expectedVersion },
        data: { ...data, version: { increment: 1 } },
      }),
    )
    if (result === null) return 'SLUG_TAKEN'
    if (result.count === 0) return 'STALE'
    return tx.category.findUniqueOrThrow({ where: { id }, select: categorySelect })
  }

  async setDisplayOrder(tx: Tx, id: string, displayOrder: number): Promise<void> {
    await tx.category.update({
      where: { id },
      data: { displayOrder, version: { increment: 1 } },
    })
  }

  async delete(tx: Tx, id: string, expectedVersion: number): Promise<boolean> {
    const { count } = await tx.category.deleteMany({ where: { id, version: expectedVersion } })
    return count > 0
  }
}

async function uniqueOrNull<T>(work: () => Promise<T>): Promise<T | null> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return null
    throw error
  }
}
