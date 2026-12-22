import { Injectable } from '@nestjs/common'

import type { Principal } from '../../common/auth/principal'
import { ApiException } from '../../common/errors/api-exception'
import { ERROR_CODES } from '../../common/errors/error-codes'
import { AuditService } from '../audit/audit.service'
import type {
  AdminColorwayDto,
  AdminProductDetailDto,
  AdminProductListDto,
  AdminSkuDto,
  CreateColorwayDto,
  CreateProductDto,
  CreateSkuDto,
  ListProductsQueryDto,
  UpdateColorwayDto,
  UpdateProductDto,
  UpdateSkuDto,
} from './dto/admin-product.dto'
import {
  type ColorwayRow,
  ProductRepository,
  type ProductRow,
  type Tx,
  UniqueViolation,
} from './product.repository'

const notFound = (what: string) =>
  new ApiException(404, ERROR_CODES.NOT_FOUND, 'Không tìm thấy ' + what + '.')
const stale = () =>
  new ApiException(
    412,
    ERROR_CODES.STALE_VERSION,
    'Dữ liệu vừa được người khác sửa. Tải lại để so sánh bản mới rồi lưu lại.',
  )
const archived = () =>
  new ApiException(409, 'PRODUCT_ARCHIVED', 'Sản phẩm đã ngừng kinh doanh, không sửa được nữa.')
const fieldConflict = (code: string, field: string, message: string) =>
  new ApiException(409, code, message, { errors: [{ field, message }] })

function priceProblem(price: number, compareAt: number | null) {
  if (compareAt !== null && compareAt <= price) {
    return new ApiException(400, ERROR_CODES.VALIDATION_FAILED, undefined, {
      errors: [{ field: 'compareAtVnd', message: 'Giá gạch phải lớn hơn giá bán.' }],
    })
  }
  return null
}

const toColorwayDto = ({ productId: _productId, ...row }: ColorwayRow): AdminColorwayDto => row

@Injectable()
export class ProductService {
  constructor(
    private readonly products: ProductRepository,
    private readonly audit: AuditService,
  ) {}

  async list(query: ListProductsQueryDto): Promise<AdminProductListDto> {
    const page = query.page ?? 1
    const pageSize = query.pageSize ?? 20
    const { items, total } = await this.products.list({
      q: query.q,
      status: query.status,
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
    return {
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        status: item.status,
        categoryId: item.categoryId,
        categoryName: item.category?.name ?? null,
        colorwayCount: item._count.colorways,
        version: item.version,
        updatedAt: item.updatedAt,
      })),
      total,
      page,
      pageSize,
    }
  }

  async detail(id: string, tx?: Tx): Promise<AdminProductDetailDto> {
    const product = await this.products.findProduct(id, tx)
    if (!product) throw notFound('sản phẩm')
    return { ...product, colorways: product.colorways.map(toColorwayDto) }
  }

  /** UC024: tạo bản nháp, khách chưa thấy */
  create(input: CreateProductDto, actor: Principal): Promise<AdminProductDetailDto> {
    return this.products.transaction(async (tx) => {
      const categoryId = input.categoryId ?? null
      if (categoryId && !(await this.products.categoryExists(categoryId, tx))) {
        throw categoryMissing()
      }
      const id = await this.products.createProduct(tx, {
        name: input.name,
        description: input.description ?? '',
        gender: input.gender ?? 'UNISEX',
        categoryId,
      })
      const after = await this.detail(id, tx)
      await this.record(tx, actor, 'product.create', 'product', id, { after })
      return after
    })
  }

  /** UC025: lưu với phiên bản cũ nhận 412, hai tab không cùng ghi được (BR-P10) */
  update(
    id: string,
    version: number,
    input: UpdateProductDto,
    actor: Principal,
  ): Promise<AdminProductDetailDto> {
    return this.products.transaction(async (tx) => {
      const before = await this.editableProduct(tx, id, version)
      if (input.categoryId && !(await this.products.categoryExists(input.categoryId, tx))) {
        throw categoryMissing()
      }
      if (!(await this.products.updateProduct(tx, id, version, input))) throw stale()
      const after = await this.detail(id, tx)
      await this.record(tx, actor, 'product.update', 'product', id, {
        before: productFields(before),
        after: productFields(after),
      })
      return after
    })
  }

  /** Gỡ khỏi cửa hàng, giữ dữ liệu. Xuất bản lại cần đủ điều kiện ở bước publish. */
  unpublish(id: string, version: number, actor: Principal) {
    return this.changeStatus(id, version, actor, 'HIDDEN', ['PUBLISHED'])
  }

  /** UC031: ngừng kinh doanh, không xóa cứng (BR-P08), lịch sử mua vẫn đọc được */
  archive(id: string, version: number, actor: Principal) {
    return this.changeStatus(id, version, actor, 'ARCHIVED', ['DRAFT', 'PUBLISHED', 'HIDDEN'])
  }

  private changeStatus(
    id: string,
    version: number,
    actor: Principal,
    status: ProductRow['status'],
    from: ProductRow['status'][],
  ): Promise<AdminProductDetailDto> {
    return this.products.transaction(async (tx) => {
      const before = await this.products.findProduct(id, tx)
      if (!before) throw notFound('sản phẩm')
      if (before.version !== version) throw stale()
      if (!from.includes(before.status)) {
        throw new ApiException(
          409,
          'INVALID_STATUS',
          'Không thể chuyển sản phẩm từ trạng thái ' + before.status + ' sang ' + status + '.',
        )
      }
      if (!(await this.products.updateProduct(tx, id, version, { status }))) throw stale()
      await this.record(tx, actor, 'product.status_change', 'product', id, {
        from: before.status,
        to: status,
      })
      return this.detail(id, tx)
    })
  }

  /** UC026: màu mới thuộc đúng mẫu, có slug riêng làm URL */
  addColorway(
    productId: string,
    input: CreateColorwayDto,
    actor: Principal,
  ): Promise<AdminColorwayDto> {
    return this.products.transaction(async (tx) => {
      const product = await this.products.findProduct(productId, tx)
      if (!product) throw notFound('sản phẩm')
      if (product.status === 'ARCHIVED') throw archived()
      const problem = priceProblem(input.priceVnd, input.compareAtVnd ?? null)
      if (problem) throw problem
      const created = await this.products.createColorway(tx, {
        ...input,
        compareAtVnd: input.compareAtVnd ?? null,
        productId,
        displayOrder: await this.products.nextColorwayOrder(tx, productId),
      })
      if (created instanceof UniqueViolation) {
        throw fieldConflict('SLUG_TAKEN', 'slug', 'Slug màu đã được dùng.')
      }
      await this.products.touchProduct(tx, productId)
      await this.record(tx, actor, 'colorway.create', 'colorway', created.id, { after: created })
      return toColorwayDto(created)
    })
  }

  /** UC027, UC029: sửa màu và giá. Giá mới chỉ áp dụng cho báo giá mới, đơn cũ giữ giá đã chụp. */
  updateColorway(
    id: string,
    version: number,
    input: UpdateColorwayDto,
    actor: Principal,
  ): Promise<AdminColorwayDto> {
    return this.products.transaction(async (tx) => {
      const before = await this.products.findColorway(id, tx)
      if (!before) throw notFound('màu')
      if (before.version !== version) throw stale()
      const product = await this.products.findProduct(before.productId, tx)
      if (product?.status === 'ARCHIVED' || before.status === 'ARCHIVED') throw archived()
      const price = input.priceVnd ?? before.priceVnd
      const compareAt = input.compareAtVnd === undefined ? before.compareAtVnd : input.compareAtVnd
      const problem = priceProblem(price, compareAt)
      if (problem) throw problem
      const result = await this.products.updateColorway(tx, id, version, input)
      if (result instanceof UniqueViolation) {
        throw fieldConflict('SLUG_TAKEN', 'slug', 'Slug màu đã được dùng.')
      }
      if (!result) throw stale()
      const after = (await this.products.findColorway(id, tx)) as ColorwayRow
      await this.products.touchProduct(tx, before.productId)
      await this.record(tx, actor, 'colorway.update', 'colorway', id, {
        before: withoutSkus(before),
        after: withoutSkus(after),
      })
      if (before.priceVnd !== after.priceVnd || before.compareAtVnd !== after.compareAtVnd) {
        await this.record(tx, actor, 'colorway.price_change', 'colorway', id, {
          from: { priceVnd: before.priceVnd, compareAtVnd: before.compareAtVnd },
          to: { priceVnd: after.priceVnd, compareAtVnd: after.compareAtVnd },
        })
      }
      return toColorwayDto(after)
    })
  }

  /** UC028: mã SKU duy nhất toàn hệ thống, mỗi cỡ một lần trong một màu */
  addSku(colorwayId: string, input: CreateSkuDto, actor: Principal): Promise<AdminSkuDto> {
    return this.products.transaction(async (tx) => {
      const colorway = await this.products.findColorway(colorwayId, tx)
      if (!colorway) throw notFound('màu')
      if (colorway.status === 'ARCHIVED') throw archived()
      if (await this.products.skuCodeExists(input.code, tx)) {
        throw fieldConflict('SKU_CODE_TAKEN', 'code', 'Mã SKU đã tồn tại, kể cả SKU đã ngừng bán.')
      }
      if (colorway.skus.some((sku) => sku.sizeCode === input.sizeCode)) {
        throw fieldConflict(
          'SKU_SIZE_TAKEN',
          'sizeCode',
          'Màu này đã có cỡ ' + input.sizeCode + '.',
        )
      }
      const created = await this.products.createSku(tx, { ...input, colorwayId })
      if (created instanceof UniqueViolation) {
        throw new ApiException(409, ERROR_CODES.CONFLICT, 'SKU vừa được tạo bởi thao tác khác.')
      }
      await this.products.touchProduct(tx, colorway.productId)
      await this.record(tx, actor, 'sku.create', 'sku', created.id, { after: created })
      return created
    })
  }

  /** Ngừng bán hoặc bán lại SKU. Không xóa, mã không được tái gán (BR-P09). */
  updateSku(id: string, input: UpdateSkuDto, actor: Principal): Promise<AdminSkuDto> {
    return this.products.transaction(async (tx) => {
      const before = await this.products.findSku(id, tx)
      if (!before) throw notFound('SKU')
      const after = await this.products.updateSku(tx, id, input)
      await this.products.touchProduct(tx, before.colorway.productId)
      await this.record(tx, actor, 'sku.update', 'sku', id, {
        before: { active: before.active, sizeSort: before.sizeSort },
        after: { active: after.active, sizeSort: after.sizeSort },
      })
      return after
    })
  }

  private async editableProduct(tx: Tx, id: string, version: number): Promise<ProductRow> {
    const product = await this.products.findProduct(id, tx)
    if (!product) throw notFound('sản phẩm')
    if (product.version !== version) throw stale()
    if (product.status === 'ARCHIVED') throw archived()
    return product
  }

  private record(
    tx: Tx,
    actor: Principal,
    action: string,
    entityType: string,
    entityId: string,
    data: Record<string, unknown>,
  ) {
    return this.audit.record(
      { actorAccountId: actor.accountId, action, entityType, entityId, data },
      tx,
    )
  }
}

function categoryMissing() {
  return new ApiException(400, ERROR_CODES.VALIDATION_FAILED, undefined, {
    errors: [{ field: 'categoryId', message: 'Danh mục không tồn tại.' }],
  })
}

function withoutSkus(row: ColorwayRow): Omit<ColorwayRow, 'skus'> {
  const fields: Partial<ColorwayRow> = { ...row }
  delete fields.skus
  return fields as Omit<ColorwayRow, 'skus'>
}

function productFields(product: {
  name: string
  description: string
  gender: string
  categoryId: string | null
}) {
  return {
    name: product.name,
    description: product.description,
    gender: product.gender,
    categoryId: product.categoryId,
  }
}
