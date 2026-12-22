import { Injectable } from '@nestjs/common'

import { CatalogRepository } from './catalog.repository'
import type { CategoryNodeDto } from './dto/category-node.dto'
import type { CategoryTreeResponseDto } from './dto/category-tree-response.dto'

@Injectable()
export class CatalogService {
  constructor(private readonly catalog: CatalogRepository) {}

  /** UC052: cây danh mục đang hiển thị, nhánh có tổ tiên bị ẩn không xuất hiện */
  async categoryTree(): Promise<CategoryTreeResponseDto> {
    const rows = await this.catalog.listCategories()
    const byParent = new Map<string | null, typeof rows>()
    for (const row of rows) {
      if (!row.visible) continue
      const siblings = byParent.get(row.parentId) ?? []
      siblings.push(row)
      byParent.set(row.parentId, siblings)
    }
    const build = (parentId: string | null, prefix: string): CategoryNodeDto[] =>
      (byParent.get(parentId) ?? []).map((row) => {
        const path = prefix + row.slug
        return {
          id: row.id,
          name: row.name,
          slug: row.slug,
          path,
          children: build(row.id, path + '/'),
        }
      })
    return { items: build(null, '') }
  }
}
