import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { getRequestId } from '../http/middleware/request-context.js';

interface AuditEntry {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  reason?: string;
}

@Injectable()
export class AuditService {
  /**
   * Ghi trong cùng transaction với thay đổi được ghi nhật ký, để hai việc cùng có hoặc cùng không.
   * Chỉ truyền dữ liệu đã bỏ thông tin nhạy cảm.
   */
  record(tx: Prisma.TransactionClient, entry: AuditEntry) {
    return tx.auditLog.create({
      data: {
        actorId: entry.actorId,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId,
        beforeRedacted: entry.before,
        afterRedacted: entry.after,
        reason: entry.reason,
        requestId: getRequestId(),
      },
    });
  }
}
