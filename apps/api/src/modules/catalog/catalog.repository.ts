import { Injectable } from '@nestjs/common'

import { PrismaService } from '../../infrastructure/database/prisma.service'

@Injectable()
export class CatalogRepository {
  constructor(private readonly db: PrismaService) {}

  /** Toàn bộ danh mục kể cả đang ẩn, việc cắt nhánh ẩn thuộc về service */
  listCategories() {
    return this.db.category.findMany({
      select: { id: true, parentId: true, name: true, slug: true, visible: true },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }],
    })
  }
}
