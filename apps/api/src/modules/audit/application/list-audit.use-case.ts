import { Inject, Injectable } from '@nestjs/common';
import type { AuditLog } from '@prisma/client';
import type { Page } from '../../../shared';
import {
  AUDIT_REPOSITORY,
  type AuditListFilter,
  type AuditRepository,
} from '../domain/ports/audit.repository';

/** Consulta paginada del log de auditoría (RF-AU-02). */
@Injectable()
export class ListAuditUseCase {
  constructor(@Inject(AUDIT_REPOSITORY) private readonly repository: AuditRepository) {}

  execute(filter: AuditListFilter): Promise<Page<AuditLog>> {
    return this.repository.list(filter);
  }
}
