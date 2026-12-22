import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common'
import { ApiCreatedResponse, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger'

import { Authenticated, CurrentPrincipal } from '../../common/auth/auth.decorators'
import type { Principal } from '../../common/auth/principal'
import { ApiProblemResponses } from '../../common/errors/api-problem-response.decorator'
import { CustomerService } from './customer.service'
import { AddressDto, AddressListDto, CreateAddressDto, UpdateAddressDto } from './dto/address.dto'
import { ProfileDto, UpdateProfileDto } from './dto/profile.dto'

@ApiTags('Me')
@Controller('me')
@Authenticated()
export class CustomerController {
  constructor(private readonly customers: CustomerService) {}

  @Get()
  @ApiOkResponse({ type: ProfileDto })
  profile(@CurrentPrincipal() principal: Principal): Promise<ProfileDto> {
    return this.customers.profile(principal.accountId)
  }

  @Patch()
  @ApiOkResponse({ type: ProfileDto })
  @ApiProblemResponses(400)
  updateProfile(
    @CurrentPrincipal() principal: Principal,
    @Body() body: UpdateProfileDto,
  ): Promise<ProfileDto> {
    return this.customers.updateProfile(principal.accountId, body)
  }

  @Get('addresses')
  @ApiOkResponse({ type: AddressListDto })
  addresses(@CurrentPrincipal() principal: Principal): Promise<AddressListDto> {
    return this.customers.addresses(principal.accountId)
  }

  @Post('addresses')
  @ApiCreatedResponse({ type: AddressDto })
  @ApiProblemResponses(400, 409)
  addAddress(
    @CurrentPrincipal() principal: Principal,
    @Body() body: CreateAddressDto,
  ): Promise<AddressDto> {
    return this.customers.addAddress(principal.accountId, body)
  }

  @Patch('addresses/:id')
  @ApiOkResponse({ type: AddressDto })
  @ApiProblemResponses(400, 404)
  updateAddress(
    @CurrentPrincipal() principal: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: UpdateAddressDto,
  ): Promise<AddressDto> {
    return this.customers.updateAddress(principal.accountId, id, body)
  }

  @Delete('addresses/:id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiProblemResponses(404)
  deleteAddress(
    @CurrentPrincipal() principal: Principal,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    return this.customers.deleteAddress(principal.accountId, id)
  }
}
