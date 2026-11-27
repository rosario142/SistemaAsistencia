import type { AlertSeverity } from '@prisma/client';
import { ValidationError } from '../../../../shared';

/** Token de inyección del repositorio de reportes. */
export const REPORT_REPOSITORY = Symbol('REPORT_REPOSITORY');

/** Tokens de inyección de los exportadores de asistencia. */
export const XLSX_ATTENDANCE_EXPORTER = Symbol('XLSX_ATTENDANCE_EXPORTER');
export const PDF_ATTENDANCE_EXPORTER = Symbol('PDF_ATTENDANCE_EXPORTER');

/** Rango de fechas inclusivo ya normalizado (UTC) que se envía a Prisma. */
export interface AttendanceDateRange {
  from: Date;
  to: Date;
}

/** Parámetros del reporte de asistencia de una sección. */
export interface AttendanceReportFilter extends AttendanceDateRange {
  sectionId: string;
}

/** Sección en forma de respuesta del contrato HTTP. */
export interface ReportSection {
  id: string;
  name: string;
  course: { name: string };
}

/** Fila del reporte de asistencia: un registro por fecha de sesión. */
export interface AttendanceBySectionRow {
  date: Date;
  present: number;
  absent: number;
  justified: number;
}

export interface AttendanceBySectionReport {
  section: ReportSection;
  rows: AttendanceBySectionRow[];
}

/** Filtro opcional por carrera del estudiante. */
export interface StudentRiskFilter {
  careerId?: string;
}

/** Datos del estudiante incluidos en el reporte de riesgo. */
export interface StudentSummary {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  email: string;
  careerId: string | null;
}

export interface StudentRiskRow {
  student: StudentSummary;
  /** Porcentaje de inasistencias (0–100) de la última evaluación. */
  absenceRate: number;
  /** Puntaje de riesgo (0–100) de la última evaluación. */
  riskScore: number;
  level: AlertSeverity;
}

/** Parámetros del reporte de carga docente. */
export interface TeacherLoadFilter {
  termId: string;
}

/** Datos del docente incluidos en el reporte de carga. */
export interface TeacherSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface TeacherLoadRow {
  teacher: TeacherSummary;
  sections: number;
  students: number;
}

/** Formatos soportados para la exportación de asistencia. */
export type AttendanceExportFormat = 'xlsx' | 'pdf';

/** Contrato común de los exportadores de asistencia. */
export interface AttendanceExporter {
  export(report: AttendanceBySectionReport): Promise<Buffer>;
}

/** Puerto de persistencia/consultas de los reportes SICAE. */
export interface ReportRepository {
  /** Devuelve `null` cuando la sección no existe. */
  getAttendanceBySection(filter: AttendanceReportFilter): Promise<AttendanceBySectionReport | null>;
  /** Última evaluación de riesgo de cada estudiante. */
  getStudentRisk(filter: StudentRiskFilter): Promise<StudentRiskRow[]>;
  /** Secciones y matrículas activas agrupadas por docente de un periodo. */
  getTeacherLoad(filter: TeacherLoadFilter): Promise<TeacherLoadRow[]>;
}

/**
 * Normaliza `from`/`to` a fechas válidas y garantiza que `from <= to`.
 * Se comparte entre el reporte en pantalla y la exportación para que ambos
 * apliquen exactamente la misma validación de negocio.
 */
export function buildAttendanceDateRange(
  from: Date | string,
  to: Date | string,
): AttendanceDateRange {
  const start = from instanceof Date ? new Date(from.getTime()) : new Date(from);
  const end = to instanceof Date ? new Date(to.getTime()) : new Date(to);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ValidationError('Los parámetros from y to deben ser fechas válidas');
  }

  if (start.getTime() > end.getTime()) {
    throw new ValidationError('La fecha inicial (from) no puede ser posterior a la fecha final (to)');
  }

  return { from: start, to: end };
}
