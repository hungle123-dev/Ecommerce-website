import { ApiProperty } from '@nestjs/swagger'

import { CategoryNodeDto } from './category-node.dto'

export class CategoryTreeResponseDto {
  @ApiProperty({ type: () => [CategoryNodeDto] })
  items!: CategoryNodeDto[]
}
