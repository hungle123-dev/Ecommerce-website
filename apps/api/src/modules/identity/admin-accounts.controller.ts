import { Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common'
import { ApiNoContentResponse, ApiTags } from '@nestjs/swagger'
import { PERMISSIONS } from '@repo/shared'

import { Authenticated, CurrentPrincipal } from '../../common/auth/auth.decorators'
import type { Principal } from '../../common/auth/principal'
import { ApiProblemResponses } from '../../common/errors/api-problem-response.decorator'
import { IdentityService } from './identity.service'

@ApiTags('Admin accounts')
@Controller('admin/accounts')
export class AdminAccountsController {
  constructor(private readonly identity: IdentityService) {}

  /** UC011: khóa tài khoản, phiên đang mở mất hiệu lực ở request kế tiếp */
  @Post(':id/lock')
  @HttpCode(204)
  @Authenticated(PERMISSIONS.ACCOUNTS_MANAGE)
  @ApiNoContentResponse()
  @ApiProblemResponses(404, 409)
  lock(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentPrincipal() principal: Principal,
  ): Promise<void> {
    return this.identity.lock(id, principal)
  }

  @Post(':id/unlock')
  @HttpCode(204)
  @Authenticated(PERMISSIONS.ACCOUNTS_MANAGE)
  @ApiNoContentResponse()
  @ApiProblemResponses(404)
  unlock(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    return this.identity.unlock(id)
  }
}
