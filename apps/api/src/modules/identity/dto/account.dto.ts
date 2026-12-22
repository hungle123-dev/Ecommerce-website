import { ApiProperty } from '@nestjs/swagger'

export class AccountDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ example: 'an@example.com' })
  email!: string

  @ApiProperty()
  emailVerified!: boolean

  @ApiProperty({ type: String, nullable: true, example: null, description: 'Vai trò nhân viên' })
  role!: string | null

  @ApiProperty({ type: [String], example: [] })
  permissions!: string[]
}

export class AcceptedDto {
  @ApiProperty({ example: 'Nếu email hợp lệ, chúng tôi đã gửi hướng dẫn tới hộp thư của bạn.' })
  message!: string
}
