import { ApiProperty } from '@nestjs/swagger'

import { CreateUserDto } from './create-user.dto'
export class UserResponseDto extends CreateUserDto {
  @ApiProperty({ format: 'uuid' })
  id!: string
  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date
}
