import { Module } from '@nestjs/common';
import { ADDRESS_REPOSITORY_PORT } from './application/port/driven/address-repository.port.js';
import { PROFILE_REPOSITORY_PORT } from './application/port/driven/profile-repository.port.js';
import { ADDRESS_USE_CASE } from './application/port/driving/address.use-case.js';
import { PROFILE_USE_CASE } from './application/port/driving/profile.use-case.js';
import { AddressService } from './application/service/address.service.js';
import { ProfileService } from './application/service/profile.service.js';
import { AddressPrismaAdapter } from './infrastructure/adapter/address-prisma.adapter.js';
import { ProfilePrismaAdapter } from './infrastructure/adapter/profile-prisma.adapter.js';
import { CustomerController } from './infrastructure/restapi/customer.controller.js';

@Module({
  controllers: [CustomerController],
  providers: [
    { provide: PROFILE_REPOSITORY_PORT, useClass: ProfilePrismaAdapter },
    { provide: ADDRESS_REPOSITORY_PORT, useClass: AddressPrismaAdapter },
    { provide: PROFILE_USE_CASE, useClass: ProfileService },
    { provide: ADDRESS_USE_CASE, useClass: AddressService },
  ],
})
export class CustomerModule {}
