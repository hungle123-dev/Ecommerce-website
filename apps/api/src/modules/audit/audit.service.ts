import { Injectable } from '@nestjs/common'

import { currentRequestId } from '../../common/request-context/request-context'
import type { Prisma } from '../../generated/prisma/client'
import { AuditRepository } from './audit.repository'

export interface AuditInput {
  actorAccountId: string | null
  /** Dạng <thực thể>.<động từ>, ví dụ category.update */
  action: string
  entityType: string
  entityId: string | null
  data?: Record<string, unknown>
}

/** Nhật ký thao tác chỉ thêm. Module khác gọi trong cùng transaction với thay đổi. */
@Injectable()
export class AuditService {
  constructor(private readonly audit: AuditRepository) {}

  record(input: AuditInput, tx?: Prisma.TransactionClient): Promise<void> {
    return this.audit.insert(
      {
        actorAccountId: input.actorAccountId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        data: JSON.parse(JSON.stringify(input.data ?? {})) as Prisma.InputJsonObject,
        requestId: currentRequestId() ?? null,
      },
      tx,
    )
  }
}
