import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  AUDIT_REPOSITORY,
  type AuditRecord,
  type AuditRepository,
} from '../domain/ports/audit.repository';

/**
 * Servicio transversal de auditoría (ADR-005).
 *
 * La auditoría es de degradación elegante: si falla la escritura del log,
 * la operación de negocio ya realizada NO se revierte ni se convierte en error.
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
}
