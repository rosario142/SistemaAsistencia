import { Inject, Injectable, Logger } from '@nestjs/common';
import type { TransactionClient } from '../../../shared';
import {
  AUDIT_REPOSITORY,
  type AuditRecord,
  type AuditRepository,
} from '../domain/ports/audit.repository';

/**
 * Servicio transversal de auditoría (ADR-005).
 *
 * - `record`: auditoría ambiental de degradación elegante. Si falla la escritura
 *   del log, la operación de negocio ya realizada NO se revierte ni se convierte
 *   en error.
 * - `recordInTx`: auditoría de los flujos críticos. Se ejecuta dentro de la
 *   transacción de la mutación y PROPAGA el error para que haga rollback.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@Inject(AUDIT_REPOSITORY) private readonly repository: AuditRepository) {}

  async record(entry: AuditRecord): Promise<void> {
    try {
      await this.repository.record(entry);
    } catch (error) {
      this.logger.error(
        `No se pudo registrar la auditoría (${entry.action}/${entry.entityType}): ${String(error)}`,
      );
    }
  }

  /** Debe llamarse dentro de `TransactionRunner.run`; un fallo revierte el cambio. */
  recordInTx(tx: TransactionClient, entry: AuditRecord): Promise<void> {
    return this.repository.recordInTx(tx, entry);
  }
}
