import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger'
import { FULL_NAME_MAX_LENGTH, PHONE_PATTERN, STREET_LINE_MAX_LENGTH } from '@repo/shared'
import { Transform } from 'class-transformer'
import { IsBoolean, IsOptional, IsString, Length, Matches } from 'class-validator'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)

export class AddressDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ example: 'Nguyễn Văn An' })
  fullName!: string

  @ApiProperty({ example: '0901234567' })
  phone!: string

  @ApiProperty({ example: '79', description: 'Mã tỉnh, thành phố' })
  provinceCode!: string

  @ApiProperty({ example: '26734', description: 'Mã phường, xã' })
  wardCode!: string

  @ApiProperty({ example: '12 Nguyễn Huệ' })
  streetLine!: string

  @ApiProperty()
  isDefault!: boolean
}

export class AddressListDto {
  @ApiProperty({ type: [AddressDto] })
  items!: AddressDto[]
}

export class CreateAddressDto {
  @ApiProperty({ example: 'Nguyễn Văn An', maxLength: FULL_NAME_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @Length(1, FULL_NAME_MAX_LENGTH, { message: 'Họ tên người nhận cần từ 1 đến 100 ký tự.' })
  fullName!: string

  @ApiProperty({ example: '0901234567' })
  @Transform(trim)
  @Matches(PHONE_PATTERN, { message: 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.' })
  phone!: string

  @ApiProperty({ example: '79' })
  @Transform(trim)
  @Matches(/^\d{1,10}$/, { message: 'Mã tỉnh không hợp lệ.' })
  provinceCode!: string

  @ApiProperty({ example: '26734' })
  @Transform(trim)
  @Matches(/^\d{1,10}$/, { message: 'Mã phường, xã không hợp lệ.' })
  wardCode!: string

  @ApiProperty({ example: '12 Nguyễn Huệ', maxLength: STREET_LINE_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @Length(1, STREET_LINE_MAX_LENGTH, { message: 'Địa chỉ cần từ 1 đến 255 ký tự.' })
  streetLine!: string

  @ApiPropertyOptional({ description: 'Đặt làm mặc định. Địa chỉ đầu tiên luôn là mặc định.' })
  @IsOptional()
  @IsBoolean()
  isDefault?: boolean
}

export class UpdateAddressDto extends PartialType(CreateAddressDto) {}
