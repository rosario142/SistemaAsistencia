import type { Request } from 'express';
import type { AuditContext } from './domain/ports/audit.repository';

/**
 * Extrae IP y user-agent de la request para la auditoría de los flujos críticos
 * (corrección de asistencia y revisión de justificaciones, CA-06).
 */
export function auditContextFrom(request: Request): AuditContext {
  const agent = request.headers['user-agent'];
  return {
    ipAddress: request.ip,
    userAgent: Array.isArray(agent) ? agent.join(', ') : agent,
  };
}
