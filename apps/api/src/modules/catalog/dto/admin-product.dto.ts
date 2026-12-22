import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { COLOR_FAMILIES, MAX_PRICE_VND, PRODUCT_GENDERS, PRODUCT_STATUSES } from '@repo/shared'
import { Transform, Type } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)
const upper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const SKU_CODE = /^[A-Z0-9]+(-[A-Z0-9]+)*$/
const EDITABLE_COLORWAY_STATUSES = ['DRAFT', 'HIDDEN', 'ARCHIVED'] as const

export class AdminSkuDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ example: 'VEL01-BLK-42' })
  code!: string

  @ApiProperty({ example: '42' })
  sizeCode!: string

  @ApiProperty({ example: 6 })
  sizeSort!: number

  @ApiProperty()
  active!: boolean
}

export class AdminColorwayDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ example: 'velocity-01-den' })
  slug!: string

  @ApiProperty({ example: 'Đen' })
  colorName!: string

  @ApiProperty({ enum: COLOR_FAMILIES, example: 'black' })
  colorFamily!: string

  @ApiProperty({ example: 2490000 })
  priceVnd!: number

  @ApiProperty({ type: Number, nullable: true, example: null })
  compareAtVnd!: number | null

  @ApiProperty({ enum: PRODUCT_STATUSES })
  status!: string

  @ApiProperty()
  displayOrder!: number

  @ApiProperty()
  version!: number

  @ApiProperty({ type: [AdminSkuDto] })
  skus!: AdminSkuDto[]
}

export class AdminProductSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ example: 'Velocity 01' })
  name!: string

  @ApiProperty({ enum: PRODUCT_STATUSES })
  status!: string

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  categoryId!: string | null

  @ApiProperty({ type: String, nullable: true, example: 'Running' })
  categoryName!: string | null

  @ApiProperty()
  colorwayCount!: number

  @ApiProperty()
  version!: number

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date
}

export class AdminProductListDto {
  @ApiProperty({ type: [AdminProductSummaryDto] })
  items!: AdminProductSummaryDto[]

  @ApiProperty()
  total!: number

  @ApiProperty()
  page!: number

  @ApiProperty()
  pageSize!: number
}

export class AdminProductDetailDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty()
  name!: string

  @ApiProperty()
  description!: string

  @ApiProperty({ enum: PRODUCT_GENDERS })
  gender!: string

  @ApiProperty({ enum: PRODUCT_STATUSES })
  status!: string

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  categoryId!: string | null

  @ApiProperty({ description: 'Gửi lại trong If-Match khi sửa sản phẩm' })
  version!: number

  @ApiProperty({ type: [AdminColorwayDto] })
  colorways!: AdminColorwayDto[]
}

export class ListProductsQueryDto {
  @ApiPropertyOptional({ description: 'Tìm theo tên' })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(80)
  q?: string

  @ApiPropertyOptional({ enum: PRODUCT_STATUSES })
  @IsOptional()
  @IsIn(PRODUCT_STATUSES)
  status?: (typeof PRODUCT_STATUSES)[number]

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  page?: number

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize?: number
}

export class CreateProductDto {
  @ApiProperty({ example: 'Velocity 02', maxLength: 160 })
  @Transform(trim)
  @IsString()
  @Length(1, 160, { message: 'Tên cần từ 1 đến 160 ký tự.' })
  name!: string

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  description?: string

  @ApiPropertyOptional({ enum: PRODUCT_GENDERS })
  @IsOptional()
  @IsIn(PRODUCT_GENDERS)
  gender?: (typeof PRODUCT_GENDERS)[number]

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  categoryId?: string | null
}

export class UpdateProductDto {
  @ApiPropertyOptional({ maxLength: 160 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 160, { message: 'Tên cần từ 1 đến 160 ký tự.' })
  name?: string

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(5000)
  description?: string

  @ApiPropertyOptional({ enum: PRODUCT_GENDERS })
  @IsOptional()
  @IsIn(PRODUCT_GENDERS)
  gender?: (typeof PRODUCT_GENDERS)[number]

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  categoryId?: string | null
}

export class CreateColorwayDto {
  @ApiProperty({ example: 'velocity-02-xanh', maxLength: 120 })
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  @Matches(SLUG, { message: 'Slug chỉ gồm chữ thường không dấu, số và gạch nối.' })
  slug!: string

  @ApiProperty({ example: 'Xanh', maxLength: 40 })
  @Transform(trim)
  @IsString()
  @Length(1, 40, { message: 'Tên màu cần từ 1 đến 40 ký tự.' })
  colorName!: string

  @ApiProperty({ enum: COLOR_FAMILIES })
  @IsIn(COLOR_FAMILIES, { message: 'Nhóm màu không hợp lệ.' })
  colorFamily!: string

  @ApiProperty({ example: 2490000, description: 'VND nguyên đồng' })
  @IsInt({ message: 'Giá là số nguyên đồng.' })
  @Min(1, { message: 'Giá phải lớn hơn 0.' })
  @Max(MAX_PRICE_VND)
  priceVnd!: number

  @ApiPropertyOptional({ type: Number, nullable: true, description: 'Giá gạch, lớn hơn giá bán' })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(MAX_PRICE_VND)
  compareAtVnd?: number | null
}

export class UpdateColorwayDto {
  @ApiPropertyOptional({ maxLength: 120 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 120)
  @Matches(SLUG, { message: 'Slug chỉ gồm chữ thường không dấu, số và gạch nối.' })
  slug?: string

  @ApiPropertyOptional({ maxLength: 40 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 40, { message: 'Tên màu cần từ 1 đến 40 ký tự.' })
  colorName?: string

  @ApiPropertyOptional({ enum: COLOR_FAMILIES })
  @IsOptional()
  @IsIn(COLOR_FAMILIES, { message: 'Nhóm màu không hợp lệ.' })
  colorFamily?: string

  @ApiPropertyOptional({ description: 'VND nguyên đồng' })
  @IsOptional()
  @IsInt({ message: 'Giá là số nguyên đồng.' })
  @Min(1, { message: 'Giá phải lớn hơn 0.' })
  @Max(MAX_PRICE_VND)
  priceVnd?: number

  @ApiPropertyOptional({ type: Number, nullable: true })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(MAX_PRICE_VND)
  compareAtVnd?: number | null

  @ApiPropertyOptional({
    enum: EDITABLE_COLORWAY_STATUSES,
    description: 'Xuất bản đi qua thao tác publish riêng',
  })
  @IsOptional()
  @IsIn(EDITABLE_COLORWAY_STATUSES)
  status?: (typeof EDITABLE_COLORWAY_STATUSES)[number]
}

export class CreateSkuDto {
  @ApiProperty({ example: 'VEL02-BLU-42', maxLength: 40 })
  @Transform(upper)
  @IsString()
  @Length(1, 40)
  @Matches(SKU_CODE, { message: 'Mã SKU gồm chữ hoa, số và gạch nối.' })
  code!: string

  @ApiProperty({ example: '42', description: 'ONE cho phụ kiện không phân cỡ' })
  @Transform(upper)
  @IsString()
  @Length(1, 10)
  sizeCode!: string

  @ApiProperty({ example: 6, description: 'Thứ tự hiển thị cỡ' })
  @IsInt()
  @Min(0)
  @Max(1000)
  sizeSort!: number
}

export class UpdateSkuDto {
  @ApiPropertyOptional({ description: 'Ngừng bán giữ nguyên mã, không xóa' })
  @IsOptional()
  @IsBoolean()
  active?: boolean

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  sizeSort?: number
}
