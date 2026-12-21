import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';
import { CurrentUser } from '../../../../../shared/http/decorators/current-user.decorator.js';
import type { AuthUser } from '../../../../../shared/auth/auth-user.js';
import {
  addressListSchema,
  addressSchema,
  createAddressSchema,
  profileSchema,
  updateAddressSchema,
  updateProfileSchema,
} from '../../../application/dto/customer.dto.js';
import type {
  AddressList,
  AddressView,
  CreateAddressInput,
  Profile,
  UpdateAddressInput,
  UpdateProfileInput,
} from '../../../application/dto/customer.dto.js';
import { ADDRESS_USE_CASE } from '../../../application/port/driving/address/address.use-case.js';
import type { AddressUseCase } from '../../../application/port/driving/address/address.use-case.js';
import { PROFILE_USE_CASE } from '../../../application/port/driving/profile/profile.use-case.js';
import type { ProfileUseCase } from '../../../application/port/driving/profile/profile.use-case.js';

@Controller('me')
export class CustomerController {
  constructor(
    @Inject(PROFILE_USE_CASE) private readonly profiles: ProfileUseCase,
    @Inject(ADDRESS_USE_CASE) private readonly addresses: AddressUseCase,
  ) {}

  @Get()
  @ApiOkResponse({ standardSchema: profileSchema })
  getProfile(@CurrentUser() user: AuthUser): Promise<Profile> {
    return this.profiles.get(user.id);
  }

  @Patch()
  @ApiOkResponse({ standardSchema: profileSchema })
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body({ schema: updateProfileSchema }) body: UpdateProfileInput,
  ): Promise<Profile> {
    return this.profiles.update(user.id, body);
  }

  @Get('addresses')
  @ApiOkResponse({ standardSchema: addressListSchema })
  listAddresses(@CurrentUser() user: AuthUser): Promise<AddressList> {
    return this.addresses.list(user.id);
  }

  @Post('addresses')
  @ApiCreatedResponse({ standardSchema: addressSchema })
  createAddress(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createAddressSchema }) body: CreateAddressInput,
  ): Promise<AddressView> {
    return this.addresses.create(user.id, body);
  }

  @Patch('addresses/:id')
  @ApiOkResponse({ standardSchema: addressSchema })
  updateAddress(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateAddressSchema }) body: UpdateAddressInput,
  ): Promise<AddressView> {
    return this.addresses.update(user.id, id, body);
  }

  @Delete('addresses/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteAddress(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.addresses.remove(user.id, id);
  }
}
