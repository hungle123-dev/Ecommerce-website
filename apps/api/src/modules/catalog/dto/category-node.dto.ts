import { ApiProperty } from '@nestjs/swagger'

export class CategoryNodeDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ example: 'Running' })
  name!: string

  @ApiProperty({ example: 'running' })
  slug!: string

  @ApiProperty({ example: 'giay/running', description: 'Đường dẫn từ gốc, dùng cho URL /c/<path>' })
  path!: string

  @ApiProperty({ type: () => [CategoryNodeDto] })
  children!: CategoryNodeDto[]
}
