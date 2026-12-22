import { Module } from '@nestjs/common'

import { DatabaseModule } from '../../infrastructure/database/database.module'
import { IdentityModule } from '../identity/identity.module'
import { CustomerController } from './customer.controller'
import { CustomerRepository } from './customer.repository'
import { CustomerService } from './customer.service'

@Module({
  imports: [DatabaseModule, IdentityModule],
  controllers: [CustomerController],
  providers: [CustomerRepository, CustomerService],
})
export class CustomerModule {}
