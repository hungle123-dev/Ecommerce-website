import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import type { AuthUser } from '../../../../shared/auth/auth-user.js';
import { CurrentUser } from '../../../../shared/decorators/current-user.decorator.js';
import { RequirePermission } from '../../../../shared/decorators/require-permission.decorator.js';
import { lockAccountSchema } from '../../application/dto/account-admin.dto.js';
import { ACCOUNT_ADMIN_USE_CASE } from '../../application/port/driving/account-admin.use-case.js';
import type { AccountAdminUseCase } from '../../application/port/driving/account-admin.use-case.js';
import type { LockAccountInput } from '../../application/dto/account-admin.dto.js';

@Controller('admin/accounts')
@RequirePermission('account.manage')
export class AccountAdminController {
  constructor(
    @Inject(ACCOUNT_ADMIN_USE_CASE)
    private readonly admin: AccountAdminUseCase,
  ) {}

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
