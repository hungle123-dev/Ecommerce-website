import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'

export class FieldErrorDto {
  @ApiProperty({ example: 'email' })
  field!: string

  @ApiProperty({ example: 'email must be an email' })
  message!: string
}

/** Problem Details (RFC 9457) kèm `code` ổn định và `requestId` */
export class ProblemDto {
  @ApiProperty({ example: 'urn:strideshop:problem:validation-failed' })
  type!: string

  @ApiProperty({ example: 'Bad Request' })
  title!: string

  @ApiProperty({ example: 400 })
  status!: number

  @ApiProperty({ example: 'Dữ liệu gửi lên không hợp lệ.' })
  detail!: string

  @ApiProperty({ example: '/api/v1/categories/tree' })
  instance!: string

  @ApiProperty({ example: 'VALIDATION_FAILED' })
  code!: string

  @ApiProperty({ format: 'uuid' })
  requestId!: string

  @ApiPropertyOptional({ type: [FieldErrorDto] })
  errors?: FieldErrorDto[]
}
