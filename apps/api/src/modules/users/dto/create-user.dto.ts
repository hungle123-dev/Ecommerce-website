import { ApiProperty } from '@nestjs/swagger'
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  USER_ROLES,
  type UserRole,
} from '@repo/shared'
import { Transform } from 'class-transformer'
import { IsBoolean, IsEmail, IsIn, IsString, Length, MaxLength } from 'class-validator'

export class CreateUserDto {
  @ApiProperty({ example: 'Trần Minh Anh', minLength: NAME_MIN_LENGTH, maxLength: NAME_MAX_LENGTH })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(NAME_MIN_LENGTH, NAME_MAX_LENGTH)
  name!: string

  @ApiProperty({ example: 'anh@example.com', format: 'email', maxLength: EMAIL_MAX_LENGTH })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(EMAIL_MAX_LENGTH)
  email!: string

  @ApiProperty({ enum: [...USER_ROLES] })
  @IsIn(USER_ROLES)
  role!: UserRole

  @ApiProperty()
  @IsBoolean()
  active!: boolean
}
