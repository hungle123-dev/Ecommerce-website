import { ApiProperty } from '@nestjs/swagger'
import { IsString, Length } from 'class-validator'

export class VerifyEmailDto {
  @ApiProperty({ description: 'Token trong liên kết email' })
  @IsString()
  @Length(20, 200)
  token!: string
}
