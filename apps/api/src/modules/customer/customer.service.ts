import { Injectable } from '@nestjs/common'
import { MAX_ADDRESSES_PER_ACCOUNT } from '@repo/shared'

import { ApiException } from '../../common/errors/api-exception'
import { ERROR_CODES } from '../../common/errors/error-codes'
import { IdentityService } from '../identity/identity.service'
import { CustomerRepository } from './customer.repository'
import type {
  AddressDto,
  AddressListDto,
  CreateAddressDto,
  UpdateAddressDto,
} from './dto/address.dto'
import type { ProfileDto, UpdateProfileDto } from './dto/profile.dto'

/** Hồ sơ và địa chỉ luôn lấy chủ sở hữu từ phiên, không từ input */
@Injectable()
export class CustomerService {
  constructor(
    private readonly customers: CustomerRepository,
    private readonly identity: IdentityService,
  ) {}

  async profile(accountId: string): Promise<ProfileDto> {
    const [email, profile] = await Promise.all([
      this.identity.emailOf(accountId),
      this.customers.findProfile(accountId),
    ])
    return { email, fullName: profile?.fullName ?? null, phone: profile?.phone ?? null }
  }

  async updateProfile(accountId: string, data: UpdateProfileDto): Promise<ProfileDto> {
    const [email, profile] = await Promise.all([
      this.identity.emailOf(accountId),
      this.customers.upsertProfile(accountId, data),
    ])
    return { email, ...profile }
  }

  async addresses(accountId: string): Promise<AddressListDto> {
    return { items: await this.customers.listAddresses(accountId) }
  }

  async addAddress(accountId: string, data: CreateAddressDto): Promise<AddressDto> {
    const address = await this.customers.createAddress(accountId, data)
    if (!address) {
      throw new ApiException(
        409,
        'ADDRESS_LIMIT_REACHED',
        'Mỗi tài khoản lưu tối đa ' + MAX_ADDRESSES_PER_ACCOUNT + ' địa chỉ.',
      )
    }
    return address
  }

  async updateAddress(accountId: string, id: string, data: UpdateAddressDto): Promise<AddressDto> {
    const address = await this.customers.updateAddress(accountId, id, data)
    // Địa chỉ của người khác trả 404 như không tồn tại, không lộ là có
    if (!address) throw new ApiException(404, ERROR_CODES.NOT_FOUND)
    return address
  }

  async deleteAddress(accountId: string, id: string): Promise<void> {
    if (!(await this.customers.deleteAddress(accountId, id))) {
      throw new ApiException(404, ERROR_CODES.NOT_FOUND)
    }
  }
}
