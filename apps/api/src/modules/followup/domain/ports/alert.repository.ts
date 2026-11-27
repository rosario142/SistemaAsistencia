import type { Alert, AlertSeverity, AlertStatus } from '@prisma/client';
import type { Page } from '../../../../shared';

/** Token de inyección del repositorio de alertas de seguimiento. */
export const ALERT_REPOSITORY = Symbol('ALERT_REPOSITORY');

/** Datos para crear una alerta (el caller fija `createdAt` con el reloj de dominio). */
export interface CreateAlertData {
  type: string;
  severity: AlertSeverity;
  message: string;
  studentId?: string;
  sectionId?: string;
  policyId?: string;
  status?: AlertStatus;
  createdAt?: Date;
}

/** Filtros del listado paginado de alertas. */
export interface AlertListFilter {
  status?: AlertStatus;
  severity?: AlertSeverity;
  page: number;
  pageSize: number;
}

/** Puerto de persistencia de alertas. */
export interface AlertRepository {
  listAlerts(filter: AlertListFilter): Promise<Page<Alert>>;
  findAlertById(id: string): Promise<Alert | null>;
  /** Alerta vigente (OPEN/ACKNOWLEDGED) para el par estudiante-política. */
  findActiveForStudentPolicy(studentId: string, policyId: string): Promise<Alert | null>;
  acknowledgeAlert(id: string, acknowledgedAt: Date): Promise<Alert>;
  resolveAlert(id: string, resolvedAt: Date): Promise<Alert>;
}
