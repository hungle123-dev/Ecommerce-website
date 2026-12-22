import { Injectable } from '@nestjs/common'
import { MAX_ADDRESSES_PER_ACCOUNT } from '@repo/shared'

import type { Prisma } from '../../generated/prisma/client'
import { PrismaService } from '../../infrastructure/database/prisma.service'
import type { CreateAddressDto, UpdateAddressDto } from './dto/address.dto'

const addressSelect = {
  id: true,
  fullName: true,
  phone: true,
  provinceCode: true,
  wardCode: true,
  streetLine: true,
  isDefault: true,
} as const

type Tx = Prisma.TransactionClient

@Injectable()
export class CustomerRepository {
  constructor(private readonly db: PrismaService) {}

  findProfile(accountId: string) {
    return this.db.customerProfile.findUnique({
      where: { accountId },
      select: { fullName: true, phone: true },
    })
  }

  upsertProfile(accountId: string, data: { fullName?: string; phone?: string }) {
    return this.db.customerProfile.upsert({
      where: { accountId },
      create: { accountId, ...data },
      update: data,
      select: { fullName: true, phone: true },
    })
  }

  listAddresses(accountId: string) {
    return this.db.address.findMany({
      where: { accountId },
      select: addressSelect,
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }],
    })
  }

  /**
   * Mọi thao tác ghi địa chỉ của một tài khoản chạy tuần tự nhờ advisory lock theo account,
   * nên đếm giới hạn và chuyển mặc định không bị hai request song song làm sai.
   */
  private withAccountLock<T>(accountId: string, work: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${'address:' + accountId}, 0))`
      return work(tx)
    })
  }

  /** null khi đã đủ số địa chỉ tối đa */
  createAddress(accountId: string, data: CreateAddressDto) {
    return this.withAccountLock(accountId, async (tx) => {
      const count = await tx.address.count({ where: { accountId } })
      if (count >= MAX_ADDRESSES_PER_ACCOUNT) return null
      const isDefault = count === 0 || data.isDefault === true
      if (isDefault) {
        await tx.address.updateMany({
          where: { accountId, isDefault: true },
          data: { isDefault: false },
        })
      }
      return tx.address.create({ data: { ...data, accountId, isDefault }, select: addressSelect })
    })
  }

  /** null khi địa chỉ không thuộc tài khoản này */
  updateAddress(accountId: string, id: string, data: UpdateAddressDto) {
    return this.withAccountLock(accountId, async (tx) => {
      const current = await tx.address.findFirst({ where: { id, accountId }, select: { id: true } })
      if (!current) return null
      const { isDefault, ...fields } = data
      // Chỉ đặt mặc định, không bỏ mặc định trực tiếp: luôn còn đúng một mặc định
      if (isDefault === true) {
        await tx.address.updateMany({
          where: { accountId, isDefault: true, NOT: { id } },
          data: { isDefault: false },
        })
      }
      return tx.address.update({
        where: { id },
        data: isDefault === true ? { ...fields, isDefault: true } : fields,
        select: addressSelect,
      })
    })
  }

  /** false khi địa chỉ không thuộc tài khoản này. Xóa mặc định thì địa chỉ mới nhất còn lại thay. */
  deleteAddress(accountId: string, id: string) {
    return this.withAccountLock(accountId, async (tx) => {
      const current = await tx.address.findFirst({
        where: { id, accountId },
        select: { isDefault: true },
      })
      if (!current) return false
      await tx.address.delete({ where: { id } })
      if (current.isDefault) {
        const next = await tx.address.findFirst({
          where: { accountId },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          select: { id: true },
        })
        if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } })
      }
      return true
    })
  }
}
