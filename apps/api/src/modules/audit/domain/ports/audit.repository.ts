import type { AuditLog } from '@prisma/client';
import type { Page, TransactionClient } from '../../../../shared';

/** Token de inyección del repositorio de auditoría. */
export const AUDIT_REPOSITORY = Symbol('AUDIT_REPOSITORY');

/**
 * Entrada de auditoría de negocio. Los valores `before`/`after` se serializan
 * a JSON en el repositorio, por lo que se acepta cualquier forma (entidad,
 * DTO, objeto plano) sin acoplar el dominio a Prisma.
 */
export interface AuditRecord {
  action: string;
  entityType: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
}

/** Datos de la request que deben viajar a la auditoría de los flujos críticos. */
export interface AuditContext {
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditListFilter {
  entityType?: string;
  userId?: string;
  page: number;
  pageSize: number;
}

/** Puerto de persistencia del log de auditoría (solo inserción + consulta). */
export interface AuditRepository {
  record(entry: AuditRecord): Promise<void>;
  /** Escribe dentro de la transacción que contiene la mutación de negocio. */
  recordInTx(tx: TransactionClient, entry: AuditRecord): Promise<void>;
  list(filter: AuditListFilter): Promise<Page<AuditLog>>;
}
