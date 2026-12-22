import { Injectable } from '@nestjs/common'

import type { Principal } from '../../common/auth/principal'
import { ApiException } from '../../common/errors/api-exception'
import { ERROR_CODES } from '../../common/errors/error-codes'
import { AuditService } from '../audit/audit.service'
import { CatalogRepository, type CategoryRow, type Tx } from './catalog.repository'
import { checkMove, depthOf, MAX_CATEGORY_DEPTH, parentMapOf, pathOf } from './domain/category-tree'
import type {
  AdminCategoryDto,
  AdminCategoryListDto,
  CreateCategoryDto,
  ReorderCategoriesDto,
  UpdateCategoryDto,
} from './dto/admin-category.dto'
import type { CategoryNodeDto } from './dto/category-node.dto'
import type { CategoryTreeResponseDto } from './dto/category-tree-response.dto'

const notFound = () => new ApiException(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy danh mục.')
const stale = () =>
  new ApiException(
    412,
    ERROR_CODES.STALE_VERSION,
    'Danh mục vừa được người khác sửa. Tải lại để xem bản mới rồi thao tác lại.',
  )
const slugTaken = () =>
  new ApiException(409, 'SLUG_TAKEN', 'Slug đã có trong cùng danh mục cha.', {
    errors: [{ field: 'slug', message: 'Slug đã có trong cùng danh mục cha.' }],
  })

@Injectable()
export class CatalogService {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly audit: AuditService,
  ) {}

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

  /** Cây đầy đủ cho quản trị, theo thứ tự duyệt cây, kể cả nút ẩn */
  async adminCategories(tx?: Tx): Promise<AdminCategoryListDto> {
    const [rows, products] = await Promise.all([
      this.catalog.listCategories(tx),
      this.catalog.productCounts(tx),
    ])
    const byId = new Map(rows.map((row) => [row.id, row]))
    const parents = parentMapOf(rows)
    const items: AdminCategoryDto[] = []
    const walk = (parentId: string | null, parentVisible: boolean) => {
      for (const row of rows.filter((item) => item.parentId === parentId)) {
        const effectiveVisible = parentVisible && row.visible
        items.push({
          ...row,
          path: pathOf(row.id, byId),
          depth: depthOf(row.id, parents),
          effectiveVisible,
          childCount: rows.filter((item) => item.parentId === row.id).length,
          productCount: products.get(row.id) ?? 0,
        })
        walk(row.id, effectiveVisible)
      }
    }
    walk(null, true)
    return { items }
  }

  private async adminCategory(tx: Tx, id: string): Promise<AdminCategoryDto> {
    const item = (await this.adminCategories(tx)).items.find((row) => row.id === id)
    if (!item) throw notFound()
    return item
  }

  /** UC020: slug trùng cùng cha bị từ chối, kể cả hai nút gốc */
  createCategory(input: CreateCategoryDto, actor: Principal): Promise<AdminCategoryDto> {
    return this.catalog.inTreeTransaction(async (tx) => {
      const rows = await this.catalog.listCategories(tx)
      const parentId = input.parentId ?? null
      if (parentId !== null) {
        if (!rows.some((row) => row.id === parentId)) {
          throw new ApiException(
            400,
            ERROR_CODES.VALIDATION_FAILED,
            'Danh mục cha không tồn tại.',
            {
              errors: [{ field: 'parentId', message: 'Danh mục cha không tồn tại.' }],
            },
          )
        }
        if (depthOf(parentId, parentMapOf(rows)) + 1 > MAX_CATEGORY_DEPTH) throw tooDeep()
      }
      if (rows.some((row) => row.parentId === parentId && row.slug === input.slug))
        throw slugTaken()
      const created = await this.catalog.create(tx, {
        parentId,
        name: input.name,
        slug: input.slug,
        visible: input.visible ?? true,
        displayOrder: await this.catalog.nextDisplayOrder(tx, parentId),
      })
      if (!created) throw slugTaken()
      await this.record(tx, actor, 'category.create', created.id, { after: created })
      return this.adminCategory(tx, created.id)
    })
  }

  /**
   * UC021, UC023: sửa tên, slug, cha hoặc cờ ẩn. Di chuyển không được tạo vòng hay vượt bốn cấp.
   * Ẩn hoặc hiện chỉ đổi cờ của nút, con giữ cài đặt riêng (BR-CA07, BR-CA08).
   */
  updateCategory(
    id: string,
    version: number,
    input: UpdateCategoryDto,
    actor: Principal,
  ): Promise<AdminCategoryDto> {
    return this.catalog.inTreeTransaction(async (tx) => {
      const rows = await this.catalog.listCategories(tx)
      const before = rows.find((row) => row.id === id)
      if (!before) throw notFound()
      if (before.version !== version) throw stale()
      const parentId = input.parentId === undefined ? before.parentId : input.parentId
      const slug = input.slug ?? before.slug
      const data: Parameters<CatalogRepository['update']>[3] = {
        name: input.name,
        slug: input.slug,
        visible: input.visible,
      }
      if (parentId !== before.parentId) {
        if (parentId !== null && !rows.some((row) => row.id === parentId)) throw notFound()
        const problem = checkMove(id, parentId, rows)
        if (problem === 'CYCLE') {
          throw new ApiException(
            409,
            'CATEGORY_CYCLE',
            'Không thể đặt danh mục vào chính nó hoặc danh mục con của nó.',
          )
        }
        if (problem === 'TOO_DEEP') throw tooDeep()
        data.parentId = parentId
        data.displayOrder = await this.catalog.nextDisplayOrder(tx, parentId)
      }
      if (rows.some((row) => row.id !== id && row.parentId === parentId && row.slug === slug)) {
        throw slugTaken()
      }
      const after = await this.catalog.update(tx, id, version, data)
      if (after === 'STALE') throw stale()
      if (after === 'SLUG_TAKEN') throw slugTaken()
      await this.record(tx, actor, 'category.update', id, { before, after })
      return this.adminCategory(tx, id)
    })
  }

  /** BR-CA09: còn danh mục con hoặc sản phẩm thì phải chuyển đi trước */
  deleteCategory(id: string, version: number, actor: Principal): Promise<void> {
    return this.catalog.inTreeTransaction(async (tx) => {
      const item = (await this.adminCategories(tx)).items.find((row) => row.id === id)
      if (!item) throw notFound()
      if (item.version !== version) throw stale()
      if (item.childCount > 0 || item.productCount > 0) {
        throw new ApiException(
          409,
          'CATEGORY_IN_USE',
          'Danh mục còn danh mục con hoặc sản phẩm. Hãy chuyển chúng sang nơi khác trước.',
        )
      }
      if (!(await this.catalog.delete(tx, id, version))) throw stale()
      await this.record(tx, actor, 'category.delete', id, { before: item })
    })
  }

  /** UC022: sắp lại toàn bộ con của một cha. Danh sách phải đúng tập con hiện có. */
  reorderCategories(input: ReorderCategoriesDto, actor: Principal): Promise<AdminCategoryListDto> {
    return this.catalog.inTreeTransaction(async (tx) => {
      const siblings = (await this.catalog.listCategories(tx)).filter(
        (row) => row.parentId === input.parentId,
      )
      const current = new Set(siblings.map((row) => row.id))
      const unique = new Set(input.ids)
      if (
        unique.size !== input.ids.length ||
        unique.size !== current.size ||
        input.ids.some((id) => !current.has(id))
      ) {
        throw new ApiException(
          409,
          'CATEGORY_ORDER_MISMATCH',
          'Danh sách không khớp các danh mục con hiện có. Tải lại rồi sắp xếp lại.',
        )
      }
      const byId = new Map(siblings.map((row) => [row.id, row]))
      for (const [index, id] of input.ids.entries()) {
        if ((byId.get(id) as CategoryRow).displayOrder !== index) {
          await this.catalog.setDisplayOrder(tx, id, index)
        }
      }
      await this.record(tx, actor, 'category.reorder', input.parentId, { ids: input.ids })
      return this.adminCategories(tx)
    })
  }

  private record(
    tx: Tx,
    actor: Principal,
    action: string,
    entityId: string | null,
    data: Record<string, unknown>,
  ) {
    return this.audit.record(
      { actorAccountId: actor.accountId, action, entityType: 'category', entityId, data },
      tx,
    )
  }
}

function tooDeep() {
  return new ApiException(
    409,
    'CATEGORY_TOO_DEEP',
    'Cây danh mục tối đa ' + (MAX_CATEGORY_DEPTH + 1) + ' cấp.',
  )
}
