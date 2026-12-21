import { Inject, Injectable } from '@nestjs/common';
import { CustomerUseCaseError } from '../../exception/customer-use-case-error.js';
import {
  becomesDefault,
  hasReachedLimit,
  MAX_ADDRESSES,
} from '../../../domain/model/address/address-rules.js';
import type {
  AddressList,
  AddressView,
  CreateAddressInput,
  UpdateAddressInput,
} from '../../dto/customer.dto.js';
import { ADDRESS_REPOSITORY_PORT } from '../../port/driven/address/address-repository.port.js';
import type {
  AddressBook,
  AddressRepositoryPort,
} from '../../port/driven/address/address-repository.port.js';
import type { AddressUseCase } from '../../port/driving/address/address.use-case.js';

@Injectable()
export class AddressService implements AddressUseCase {
  constructor(
    @Inject(ADDRESS_REPOSITORY_PORT)
    private readonly addresses: AddressRepositoryPort,
  ) {}

  async list(accountId: string): Promise<AddressList> {
    return { items: await this.addresses.list(accountId) };
  }

  create(accountId: string, input: CreateAddressInput): Promise<AddressView> {
    return this.addresses.transaction(accountId, async (book) => {
      const count = await book.count();
      if (hasReachedLimit(count)) {
        throw new CustomerUseCaseError(
          'ADDRESS_LIMIT_REACHED',
          `Bạn chỉ lưu được tối đa ${MAX_ADDRESSES} địa chỉ.`,
        );
      }
      const isDefault = becomesDefault(count, input.isDefault);
      if (isDefault) await book.clearDefault();
      return book.create(input, isDefault);
    });
  }

  update(
    accountId: string,
    id: string,
    input: UpdateAddressInput,
  ): Promise<AddressView> {
    return this.addresses.transaction(accountId, async (book) => {
      await this.requireOwned(book, id);
      if (input.isDefault) await book.clearDefault();
      return book.update(id, input);
    });
  }

  remove(accountId: string, id: string): Promise<void> {
    return this.addresses.transaction(accountId, async (book) => {
      const address = await this.requireOwned(book, id);
      await book.delete(id);
      // Còn địa chỉ thì luôn phải có một mặc định.
      if (address.isDefault) await book.makeNewestDefault();
    });
  }

  /** Địa chỉ của người khác được báo là không tồn tại, không tiết lộ nó có thật. */
  private async requireOwned(book: AddressBook, id: string) {
    const address = await book.findOwned(id);
    if (!address) throw new CustomerUseCaseError('ADDRESS_NOT_FOUND');
    return address;
  }
}
