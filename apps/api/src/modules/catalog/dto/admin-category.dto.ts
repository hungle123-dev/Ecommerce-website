import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  ValidateIf,
} from 'class-validator'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const SLUG_MESSAGE = 'Slug chỉ gồm chữ thường không dấu, số và gạch nối.'

export class AdminCategoryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  parentId!: string | null

  @ApiProperty({ example: 'Running' })
  name!: string

  @ApiProperty({ example: 'running' })
  slug!: string

  @ApiProperty({ example: 'giay/running' })
  path!: string

  @ApiProperty({ example: 1, description: 'Gốc là 0, tối đa 3' })
  depth!: number

  @ApiProperty({ description: 'Cài đặt ẩn hoặc hiện của riêng nút' })
  visible!: boolean

  @ApiProperty({ description: 'Hiển thị thật cho khách: nút và mọi tổ tiên đều đang hiện' })
  effectiveVisible!: boolean

  @ApiProperty()
  displayOrder!: number

  @ApiProperty({ description: 'Gửi lại trong If-Match khi sửa hoặc xóa' })
  version!: number

  @ApiProperty()
  childCount!: number

  @ApiProperty()
  productCount!: number
}

export class AdminCategoryListDto {
  @ApiProperty({ type: [AdminCategoryDto], description: 'Theo thứ tự duyệt cây' })
  items!: AdminCategoryDto[]
}

export class CreateCategoryDto {
  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  parentId?: string | null

  @ApiProperty({ example: 'Trail', maxLength: 80 })
  @Transform(trim)
  @IsString()
  @Length(1, 80, { message: 'Tên cần từ 1 đến 80 ký tự.' })
  name!: string

  @ApiProperty({ example: 'trail', maxLength: 80 })
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  @Matches(SLUG, { message: SLUG_MESSAGE })
  slug!: string

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  visible?: boolean
}

export class UpdateCategoryDto {
  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Đổi cha, null để thành gốc',
  })
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  parentId?: string | null

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 80, { message: 'Tên cần từ 1 đến 80 ký tự.' })
  name?: string

  @ApiPropertyOptional({ maxLength: 80 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, 80)
  @Matches(SLUG, { message: SLUG_MESSAGE })
  slug?: string

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  visible?: boolean
}

export class ReorderCategoriesDto {
  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'Cha của nhóm anh em' })
  @ValidateIf((_, value) => value !== null)
  @IsUUID()
  parentId!: string | null

  @ApiProperty({ type: [String], description: 'Toàn bộ ID con của cha, theo thứ tự mới' })
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  ids!: string[]
}
