import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiException } from '../shared/errors/api.exception.js';
import { PrismaService } from '../database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type {
  AddressList,
  AddressView,
  CreateAddressInput,
  UpdateAddressInput,
} from './dto/customer.dto.js';

const MAX_ADDRESSES = 10;

const view = ({
  id,
  fullName,
  phone,
  province,
  ward,
  streetLine,
  isDefault,
}: AddressView): AddressView => ({
  id,
  fullName,
  phone,
  province,
  ward,
  streetLine,
  isDefault,
});

@Injectable()
export class AddressService {
  constructor(private readonly prisma: PrismaService) {}

  async list(accountId: string): Promise<AddressList> {
    const rows = await this.prisma.address.findMany({
      where: { accountId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
    });
    return { items: rows.map(view) };
  }

  create(accountId: string, input: CreateAddressInput): Promise<AddressView> {
    return this.inTransaction(accountId, async (tx) => {
      const count = await tx.address.count({ where: { accountId } });
      if (count >= MAX_ADDRESSES) {
        throw new ApiException(
          HttpStatus.CONFLICT,
          'ADDRESS_LIMIT_REACHED',
          `Bạn chỉ lưu được tối đa ${MAX_ADDRESSES} địa chỉ.`,
        );
      }
      // Địa chỉ đầu tiên tự làm mặc định.
      const isDefault = count === 0 || input.isDefault === true;
      if (isDefault) await this.clearDefault(tx, accountId);
      const created = await tx.address.create({
        data: { ...input, accountId, isDefault },
      });
      return view(created);
    });
  }

  update(
    accountId: string,
    id: string,
    input: UpdateAddressInput,
  ): Promise<AddressView> {
    return this.inTransaction(accountId, async (tx) => {
      await this.findOwned(tx, accountId, id);
      if (input.isDefault) await this.clearDefault(tx, accountId);
      return view(await tx.address.update({ where: { id }, data: input }));
    });
  }

  remove(accountId: string, id: string): Promise<void> {
    return this.inTransaction(accountId, async (tx) => {
      const address = await this.findOwned(tx, accountId, id);
      await tx.address.delete({ where: { id } });
      if (!address.isDefault) return;

      // Còn địa chỉ thì luôn phải có một mặc định: chọn địa chỉ mới nhất.
      const next = await tx.address.findFirst({
        where: { accountId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      });
      if (next) {
        await tx.address.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    });
  }

  /** Khóa dòng tài khoản để hai yêu cầu cùng lúc xếp hàng, không vượt giới hạn hay tạo hai mặc định. */
  private inTransaction<T>(
    accountId: string,
    work: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM accounts WHERE id = ${accountId}::uuid FOR UPDATE`;
      return work(tx);
    });
  }

  private clearDefault(tx: Prisma.TransactionClient, accountId: string) {
    return tx.address.updateMany({
      where: { accountId, isDefault: true },
      data: { isDefault: false },
    });
  }

  /** Địa chỉ của người khác được báo là không tồn tại, không tiết lộ nó có thật. */
  private async findOwned(
    tx: Prisma.TransactionClient,
    accountId: string,
    id: string,
  ) {
    const address = await tx.address.findFirst({ where: { id, accountId } });
    if (!address) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'ADDRESS_NOT_FOUND');
    }
    return address;
  }
}
