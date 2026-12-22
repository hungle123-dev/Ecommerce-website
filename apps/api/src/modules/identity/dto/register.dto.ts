import { ApiProperty } from '@nestjs/swagger'
import { EMAIL_MAX_LENGTH, normalizeEmail, PASSWORD_MAX_LENGTH } from '@repo/shared'
import { Transform } from 'class-transformer'
import { IsEmail, IsString, MaxLength } from 'class-validator'

export class RegisterDto {
  @ApiProperty({ example: 'an@example.com', maxLength: EMAIL_MAX_LENGTH })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeEmail(value) : value,
  )
  @IsEmail({}, { message: 'Email không hợp lệ.' })
  @MaxLength(EMAIL_MAX_LENGTH)
  email!: string

  @ApiProperty({ example: 'mat-khau-dai', minLength: 8, maxLength: PASSWORD_MAX_LENGTH })
  @IsString()
  @MaxLength(PASSWORD_MAX_LENGTH, { message: 'Mật khẩu quá dài.' })
  password!: string
}
