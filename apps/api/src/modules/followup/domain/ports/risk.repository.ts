import type { Alert, AlertSeverity, RiskAssessment } from '@prisma/client';
import type { Page } from '../../../../shared';
import type { CreateAlertData } from './alert.repository';

/** Token de inyección del repositorio de evaluaciones de riesgo. */
export const RISK_REPOSITORY = Symbol('RISK_REPOSITORY');

/** Desglose de asistencia de un estudiante en una sección. */
export interface SectionAttendanceSnapshot {
  sectionId: string;
  totalSessions: number;
  absences: number;
  justifiedAbsences: number;
}

/**
 * Datos agregados de asistencia de un estudiante, considerando sus matrículas
 * ACTIVE y únicamente las sesiones CLOSED de esas secciones.
 */
export interface StudentAttendanceSnapshot {
  studentId: string;
  careerId: string | null;
  totalSessions: number;
  absences: number;
  justifiedAbsences: number;
  sections: SectionAttendanceSnapshot[];
}

/** Filtros del listado paginado de evaluaciones de riesgo. */
export interface RiskAssessmentListFilter {
  level?: AlertSeverity;
  studentId?: string;
  page: number;
  pageSize: number;
}

/** Datos de una evaluación de riesgo a persistir. */
export interface RiskAssessmentData {
  studentId: string;
  evaluatedAt: Date;
  totalSessions: number;
  absences: number;
  justifiedAbsences: number;
  /** Porcentaje de ausencias (0-100), sin redondear. */
  absencesRate: number;
  /** Tasa redondeada, 0-100. */
  riskScore: number;
  level: AlertSeverity;
  /** Información adicional del cálculo (se serializa a JSON). */
  factors?: unknown;
}

/** Resultado de persistir una evaluación y sus alertas. */
export interface RiskEvaluationWriteResult {
  assessment: RiskAssessment;
  alerts: Alert[];
  /** Número real de alertas insertadas (sin duplicados). */
  alertsCreated: number;
}

/** Puerto de persistencia de evaluaciones de riesgo. */
export interface RiskRepository {
  /**
   * Estudiantes a evaluar: con matrícula ACTIVE o, si se indican IDs,
   * únicamente los indicados que existan (sin repetidos).
   */
  listCandidateStudentIds(studentIds?: string[]): Promise<string[]>;
  findAttendanceSnapshot(studentId: string): Promise<StudentAttendanceSnapshot | null>;
  listRiskAssessments(filter: RiskAssessmentListFilter): Promise<Page<RiskAssessment>>;
  /**
   * Guarda la evaluación y las alertas en una MISMA transacción. Antes de
   * insertar cada alerta vuelve a descartar duplicados OPEN/ACKNOWLEDGED del
   * mismo estudiante y política (protección ante evaluaciones concurrentes).
   */
  saveEvaluation(
    data: RiskAssessmentData,
    alerts: CreateAlertData[],
  ): Promise<RiskEvaluationWriteResult>;
}
