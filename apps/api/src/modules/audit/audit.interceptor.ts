import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { Observable, tap } from 'rxjs';
import type { AuthUser } from '../identity/presentation/types/auth-user.type';
import { AuditService } from './application/audit.service';

/** Request enriquecido por los controladores con snapshots de auditoría. */
export interface AuditRequest extends Request {
  user?: AuthUser;
  auditBefore?: unknown;
  auditAfter?: unknown;
}

/**
 * Adjunta el estado anterior/posterior de una mutación para que el
 * interceptor global registre `before`/`after` reales (ADR-005, RF-AU-01).
 * Debe llamarse en el controlador ANTES de ejecutar el caso de uso.
 */
export function setAuditSnapshot(
  request: Request,
  snapshot: { before?: unknown; after?: unknown },
): void {
  const auditRequest = request as AuditRequest;
  if (snapshot.before !== undefined) auditRequest.auditBefore = snapshot.before;
  if (snapshot.after !== undefined) auditRequest.auditAfter = snapshot.after;
}

/** Traducción de la primera segmento de la ruta al tipo de entidad del log. */
const ENTITY_TYPES: Record<string, string> = {
  auth: 'User',
  users: 'User',
  roles: 'Role',
  careers: 'Career',
  terms: 'Term',
  courses: 'Course',
  sections: 'Section',
  sessions: 'ClassSession',
  students: 'Student',
  enrollments: 'Enrollment',
  attendance: 'AttendanceRecord',
  justifications: 'JustificationRequest',
  policies: 'AttendancePolicy',
  'risk-assessments': 'RiskAssessment',
  alerts: 'Alert',
  reports: 'Report',
  audit: 'AuditLog',
};

const MUTATION_METHODS = ['POST', 'PATCH', 'PUT', 'DELETE'];

/**
 * Interceptor global de auditoría ambiental (ADR-005).
 *
 * Registra toda mutación HTTP exitosa con usuario, IP, user-agent y el body
 * saneado. Las operaciones que ya escriben una entrada específica desde su
 * caso de uso (corrección de asistencia, revisión de justificación) se omiten
 * aquí para evitar duplicados.
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private readonly audit: AuditService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const request = context.switchToHttp().getRequest<AuditRequest>();
    const path = request.originalUrl.split('?')[0] ?? request.url;
    if (!MUTATION_METHODS.includes(request.method) || this.hasDomainAudit(request.method, path)) {
      return next.handle();
    }

    return next.handle().pipe(
      tap((body: unknown) => {
        // No se espera: AuditService ya absorbe sus propios errores.
        void this.audit.record({
          action: this.actionFor(request.method, path),
          entityType: this.entityTypeFor(path),
          entityId: this.entityIdFrom(body),
          before: request.auditBefore,
          after: request.auditAfter ?? this.sanitize(request.body),
          userId: request.user?.id ?? this.userIdFromResponse(body),
          ipAddress: request.ip,
          userAgent: this.userAgentFrom(request),
        });
      }),
    );
  }

  /** Estas rutas registran su propia entrada de auditoría de negocio. */
  private hasDomainAudit(method: string, path: string): boolean {
    if (method !== 'PATCH') return false;
    return (
      /^\/api\/v1\/attendance\/[^/]+$/.test(path) ||
      /^\/api\/v1\/justifications\/[^/]+\/review$/.test(path)
    );
  }

  private actionFor(method: string, path: string): string {
    if (method === 'POST' && path.endsWith('/auth/login')) return 'LOGIN';
    if (method === 'POST' && path.endsWith('/auth/forgot-password')) return 'PASSWORD_RESET_REQUEST';
    if (method === 'POST' && path.endsWith('/auth/reset-password')) return 'PASSWORD_RESET';
    switch (method) {
      case 'POST':
        return 'CREATED';
      case 'PATCH':
      case 'PUT':
        return 'UPDATED';
      case 'DELETE':
        return 'DELETED';
      default:
        return 'UNKNOWN';
    }
  }

  private entityTypeFor(path: string): string {
    const segments = path.replace(/^\/api\/v1\/?/, '').split('/').filter(Boolean);
    const first = segments[0] ?? 'unknown';
    return ENTITY_TYPES[first] ?? first;
  }

  private entityIdFrom(body: unknown): string | undefined {
    if (!body || typeof body !== 'object') return undefined;
    const value = body as { id?: unknown; user?: { id?: unknown } };
    if (typeof value.id === 'string') return value.id;
    if (typeof value.user?.id === 'string') return value.user.id;
    return undefined;
  }

  private userIdFromResponse(body: unknown): string | undefined {
    if (!body || typeof body !== 'object') return undefined;
    const value = body as { user?: { id?: unknown } };
    return typeof value.user?.id === 'string' ? value.user.id : undefined;
  }

  private userAgentFrom(request: AuditRequest): string | undefined {
    const agent = request.headers['user-agent'];
    if (Array.isArray(agent)) return agent.join(', ');
    return agent;
  }

  /** Elimina secretos, archivos y valores excesivamente largos del body. */
  private sanitize(value: unknown, depth = 0): unknown {
    if (value === null || value === undefined || depth > 5) return value;
    if (Buffer.isBuffer(value)) return '[archivo]';
    if (Array.isArray(value)) return value.map((item) => this.sanitize(item, depth + 1));
    if (typeof value === 'object') {
      const result: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        if (/password|token|secret|authorization/i.test(key)) continue;
        result[key] = this.sanitize(item, depth + 1);
      }
      return result;
    }
    if (typeof value === 'string' && value.length > 2000) return value.slice(0, 2000);
    return value;
  }
}
