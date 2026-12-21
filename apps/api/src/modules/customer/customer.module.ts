import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ADDRESS_REPOSITORY_PORT } from './application/port/driven/address/address-repository.port.js';
import { PROFILE_REPOSITORY_PORT } from './application/port/driven/profile/profile-repository.port.js';
import { ADDRESS_USE_CASE } from './application/port/driving/address/address.use-case.js';
import { PROFILE_USE_CASE } from './application/port/driving/profile/profile.use-case.js';
import { AddressService } from './application/service/address/address.service.js';
import { ProfileService } from './application/service/profile/profile.service.js';
import { AddressPrismaAdapter } from './infrastructure/adapter/address/address-prisma.adapter.js';
import { ProfilePrismaAdapter } from './infrastructure/adapter/profile/profile-prisma.adapter.js';
import { CustomerErrorFilter } from './infrastructure/exceptionhandler/customer-error.filter.js';
import { CustomerController } from './infrastructure/restapi/public/customer.controller.js';

@Module({
  controllers: [CustomerController],
  providers: [
    { provide: PROFILE_REPOSITORY_PORT, useClass: ProfilePrismaAdapter },
    { provide: ADDRESS_REPOSITORY_PORT, useClass: AddressPrismaAdapter },
    { provide: PROFILE_USE_CASE, useClass: ProfileService },
    { provide: ADDRESS_USE_CASE, useClass: AddressService },
    // Lỗi application -> HTTP
    { provide: APP_FILTER, useClass: CustomerErrorFilter },
  ],
})
export class CustomerModule {}
