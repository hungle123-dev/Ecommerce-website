import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { FULL_NAME_MAX_LENGTH, PHONE_PATTERN } from '@repo/shared'
import { Transform } from 'class-transformer'
import { IsOptional, IsString, Length, Matches } from 'class-validator'

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value)

export class ProfileDto {
  @ApiProperty({ example: 'an@example.com' })
  email!: string

  @ApiProperty({ type: String, nullable: true, example: 'Nguyễn Văn An' })
  fullName!: string | null

  @ApiProperty({ type: String, nullable: true, example: '0901234567' })
  phone!: string | null
}

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Nguyễn Văn An', maxLength: FULL_NAME_MAX_LENGTH })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @Length(1, FULL_NAME_MAX_LENGTH, { message: 'Họ tên cần từ 1 đến 100 ký tự.' })
  fullName?: string

  @ApiPropertyOptional({ example: '0901234567' })
  @IsOptional()
  @Transform(trim)
  @Matches(PHONE_PATTERN, { message: 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0.' })
  phone?: string
}
