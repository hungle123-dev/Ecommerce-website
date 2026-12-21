import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../shared/decorators/current-user.decorator.js';
import type { AuthUser } from '../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../shared/decorators/require-permission.decorator.js';
import { AccountAdminService } from './account-admin.service.js';
import { lockAccountSchema } from './dto/account-admin.dto.js';
import type { LockAccountInput } from './dto/account-admin.dto.js';

@Controller('admin/accounts')
@RequirePermission('account.manage')
export class AccountAdminController {
  constructor(private readonly admin: AccountAdminService) {}

  @Post(':id/lock')
  @HttpCode(HttpStatus.NO_CONTENT)
  lock(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: lockAccountSchema }) body: LockAccountInput,
  ): Promise<void> {
    return this.admin.lock(actor.id, id, body.reason);
  }

  @Post(':id/unlock')
  @HttpCode(HttpStatus.NO_CONTENT)
  unlock(
    @CurrentUser() actor: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: lockAccountSchema }) body: LockAccountInput,
  ): Promise<void> {
    return this.admin.unlock(actor.id, id, body.reason);
  }
}
