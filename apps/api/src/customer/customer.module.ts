import { Module } from '@nestjs/common';
import { AddressService } from './address.service.js';
import { CustomerController } from './customer.controller.js';
import { ProfileService } from './profile.service.js';

@Module({
  controllers: [CustomerController],
  providers: [ProfileService, AddressService],
})
export class CustomerModule {}
