import { Injectable } from '@nestjs/common'

import type { Prisma } from '../../generated/prisma/client'
import { PrismaService } from '../../infrastructure/database/prisma.service'

export interface AuditEntry {
  actorAccountId: string | null
  action: string
  entityType: string
  entityId: string | null
  data: Prisma.InputJsonObject
  requestId: string | null
}

@Injectable()
export class AuditRepository {
  constructor(private readonly db: PrismaService) {}

  /** Ghi trong transaction của thao tác nghiệp vụ nếu có, để nhật ký và thay đổi cùng thành công */
  async insert(entry: AuditEntry, tx?: Prisma.TransactionClient): Promise<void> {
    await (tx ?? this.db).auditLog.create({ data: entry })
  }
}
