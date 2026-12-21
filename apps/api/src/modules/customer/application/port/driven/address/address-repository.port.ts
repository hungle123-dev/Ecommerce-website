import type {
  AddressView,
  CreateAddressInput,
  UpdateAddressInput,
} from '../../../dto/customer.dto.js';

/** Các thao tác trên sổ địa chỉ của một tài khoản, chạy trong một giao dịch đã khóa. */
export interface AddressBook {
  count(): Promise<number>;
  /** Trả null khi địa chỉ không có hoặc của người khác. */
  findOwned(id: string): Promise<AddressView | null>;
  create(input: CreateAddressInput, isDefault: boolean): Promise<AddressView>;
  update(id: string, input: UpdateAddressInput): Promise<AddressView>;
  delete(id: string): Promise<void>;
  clearDefault(): Promise<void>;
  makeNewestDefault(): Promise<void>;
}

/**
 * Cổng ra: địa chỉ giao hàng. Cài đặt: infrastructure/adapter/address-prisma.adapter.ts.
 * `transaction` khóa tài khoản để hai yêu cầu cùng lúc xếp hàng, không vượt giới hạn hay tạo hai mặc định.
 */
export interface AddressRepositoryPort {
  list(accountId: string): Promise<AddressView[]>;
  transaction<T>(
    accountId: string,
    work: (book: AddressBook) => Promise<T>,
  ): Promise<T>;
}

export const ADDRESS_REPOSITORY_PORT = Symbol('AddressRepositoryPort');
