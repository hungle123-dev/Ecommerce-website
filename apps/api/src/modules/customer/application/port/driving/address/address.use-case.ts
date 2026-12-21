import type {
  AddressList,
  AddressView,
  CreateAddressInput,
  UpdateAddressInput,
} from '../../../dto/customer.dto.js';

/** Cổng vào: sổ địa chỉ của khách đang đăng nhập. Cài đặt: application/service/address.service.ts. */
export interface AddressUseCase {
  list(accountId: string): Promise<AddressList>;
  create(accountId: string, input: CreateAddressInput): Promise<AddressView>;
  update(
    accountId: string,
    id: string,
    input: UpdateAddressInput,
  ): Promise<AddressView>;
  remove(accountId: string, id: string): Promise<void>;
}

export const ADDRESS_USE_CASE = Symbol('AddressUseCase');
