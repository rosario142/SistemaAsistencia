import { Injectable } from '@nestjs/common';
import type { AuditLog, Prisma } from '@prisma/client';
import { Page, PrismaService, type TransactionClient } from '../../../shared';
import {
  type AuditListFilter,
  type AuditRecord,
  type AuditRepository,
} from '../domain/ports/audit.repository';

/** Implementación Prisma del puerto `AuditRepository`. */
@Injectable()
export class PrismaAuditRepository implements AuditRepository {
  constructor(private readonly prisma: PrismaService) {}

  record(entry: AuditRecord): Promise<void> {
    return this.write(this.prisma, entry);
  }

  /** La escritura ocurre en la MISMA transacción que la mutación auditada. */
  recordInTx(tx: TransactionClient, entry: AuditRecord): Promise<void> {
    return this.write(tx, entry);
  }

  list(filter: AuditListFilter): Promise<Page<AuditLog>> {
    const where: Prisma.AuditLogWhereInput = {
      ...(filter.entityType ? { entityType: filter.entityType } : {}),
      ...(filter.userId ? { userId: filter.userId } : {}),
    };

    return Page.build(
      filter.page,
      filter.pageSize,
      (args) =>
        this.prisma.auditLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          ...args,
        }),
      () => this.prisma.auditLog.count({ where }),
    );
  }

  /** Cliente Prisma usual o de transacción: ambos exponen `auditLog.create`. */
  private async write(
    db: Pick<PrismaService, 'auditLog'> | TransactionClient,
    entry: AuditRecord,
  ): Promise<void> {
    await db.auditLog.create({
      data: {
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        before: this.toJson(entry.before),
        after: this.toJson(entry.after),
        userId: entry.userId,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
      },
    });
  }

  /** Convierte cualquier valor a un valor JSON válido para Prisma. */
  private toJson(value: unknown): Prisma.InputJsonValue | undefined {
    if (value === undefined || value === null) return undefined;
    try {
      return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
    } catch {
      // Un valor no serializable no debe impedir el registro de la auditoría.
      return undefined;
    }
  }
}
