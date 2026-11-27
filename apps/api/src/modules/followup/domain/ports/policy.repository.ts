import type { AttendancePolicy } from '@prisma/client';
import type { Page } from '../../../../shared';

/** Token de inyección del repositorio de políticas de asistencia. */
export const POLICY_REPOSITORY = Symbol('POLICY_REPOSITORY');

/** Datos de alta de una política (global si `careerId` no se indica). */
export interface CreatePolicyData {
  name: string;
  maxAbsences: number;
  /** Porcentaje de inasistencias que dispara la alerta (0-100). */
  absencePercentageThreshold: number;
  toleranceMinutes: number;
  careerId?: string;
  active?: boolean;
}

/** Filtros opcionales del listado de políticas. */
export interface PolicyListFilter {
  page: number;
  pageSize: number;
  active?: boolean;
  careerId?: string;
}

/** Puerto de persistencia de políticas de asistencia. */
export interface PolicyRepository {
  careerExists(id: string): Promise<boolean>;
  findByName(name: string, careerId?: string | null): Promise<AttendancePolicy | null>;
  createPolicy(data: CreatePolicyData): Promise<AttendancePolicy>;
  listPolicies(filter: PolicyListFilter): Promise<Page<AttendancePolicy>>;
  /**
   * Políticas activas aplicables a un estudiante: las globales (`careerId null`)
   * y las de su carrera. Si la carrera es `null` sólo se devuelven las globales.
   */
  listApplicablePolicies(careerId: string | null): Promise<AttendancePolicy[]>;
}
