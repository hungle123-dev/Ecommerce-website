import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../shared/persistence/prisma.service.js';
import type { Prisma } from '../../../../../generated/prisma/client.js';
import type {
  AddressView,
  CreateAddressInput,
  UpdateAddressInput,
} from '../../../application/dto/customer.dto.js';
import type {
  AddressBook,
  AddressRepositoryPort,
} from '../../../application/port/driven/address/address-repository.port.js';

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

const bookOf = (
  tx: Prisma.TransactionClient,
  accountId: string,
): AddressBook => ({
  count: () => tx.address.count({ where: { accountId } }),

  async findOwned(id) {
    const row = await tx.address.findFirst({ where: { id, accountId } });
    return row && view(row);
  },

  async create(input: CreateAddressInput, isDefault) {
    return view(
      await tx.address.create({ data: { ...input, accountId, isDefault } }),
    );
  },

  async update(id, input: UpdateAddressInput) {
    return view(await tx.address.update({ where: { id }, data: input }));
  },

  async delete(id) {
    await tx.address.delete({ where: { id } });
  },

  async clearDefault() {
    await tx.address.updateMany({
      where: { accountId, isDefault: true },
      data: { isDefault: false },
    });
  },

  async makeNewestDefault() {
    const newest = await tx.address.findFirst({
      where: { accountId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    if (newest) {
      await tx.address.update({
        where: { id: newest.id },
        data: { isDefault: true },
      });
    }
  },
});

@Injectable()
export class AddressPrismaAdapter implements AddressRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async list(accountId: string): Promise<AddressView[]> {
    const rows = await this.prisma.address.findMany({
      where: { accountId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(view);
  }

  transaction<T>(
    accountId: string,
    work: (book: AddressBook) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM accounts WHERE id = ${accountId}::uuid FOR UPDATE`;
      return work(bookOf(tx, accountId));
    });
  }
}
