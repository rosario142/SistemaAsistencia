import type { AttendanceSource, AttendanceStatus, ClassSessionStatus, Prisma } from '@prisma/client';
import type { Page, TransactionClient } from '../../../../shared';

/** Token de inyección del repositorio de asistencia. */
export const ATTENDANCE_REPOSITORY = Symbol('ATTENDANCE_REPOSITORY');

/** Datos mínimos de la sesión necesarios para validar un marcado. */
export interface MarkSessionContext {
  id: string;
  sectionId: string;
  status: ClassSessionStatus;
}

/** Registro de asistencia con el contexto de sesión, sección y estudiante. */
export type AttendanceRecordWithContext = Prisma.AttendanceRecordGetPayload<{
  include: {
    session: {
      select: {
        id: true;
        date: true;
        sectionId: true;
        section: {
          select: {
            id: true;
            name: true;
            termId: true;
            course: { select: { name: true } };
          };
        };
      };
    };
    student: { select: { id: true; code: true; firstName: true; lastName: true } };
  };
}>;

/** Datos de un marcado individual (o de cada elemento del marcado masivo). */
export interface CreateMarkData {
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  source?: AttendanceSource;
  notes?: string;
  /** Matrícula ACTIVA que vincula al estudiante con la sección de la sesión. */
  enrollmentId: string;
  markedById?: string;
  markedAt: Date;
}

/** Entrada del marcado masivo. */
export interface BulkMarkData {
  sessionId: string;
  marks: CreateMarkData[];
}

/** Resultado del marcado masivo: inserciones frente a actualizaciones. */
export interface BulkMarkResult {
  created: number;
  updated: number;
}

/** Filtros de consulta paginada de registros de asistencia. */
export interface AttendanceListFilter {
  sessionId?: string;
  studentId?: string;
  status?: AttendanceStatus;
  page: number;
  pageSize: number;
}

/** Filtros del resumen de asistencia de un estudiante. */
export interface AttendanceSummaryFilter {
  studentId: string;
  termId?: string;
}

/** Totales por estado y tasa de inasistencia (0–100, dos decimales). */
export interface AttendanceSummary {
  total: number;
  present: number;
  absent: number;
  justified: number;
  late: number;
  absenceRate: number;
}

/** Puerto de persistencia de registros de asistencia. */
export interface AttendanceRepository {
  findMarkSession(sessionId: string): Promise<MarkSessionContext | null>;
  findStudentById(studentId: string): Promise<{ id: string } | null>;
  findStudentIdByEmail(email: string): Promise<string | null>;
  findActiveEnrollment(sectionId: string, studentId: string): Promise<{ id: string } | null>;
  findExistingStudentIds(studentIds: string[]): Promise<string[]>;
  findActiveEnrollments(
    sectionId: string,
    studentIds: string[],
  ): Promise<Array<{ id: string; studentId: string }>>;
  upsertMark(data: CreateMarkData): Promise<AttendanceRecordWithContext>;
  /** Inserta o actualiza todos los registros en UNA sola transacción. */
  bulkMark(data: BulkMarkData): Promise<BulkMarkResult>;
  findById(id: string, tx?: TransactionClient): Promise<AttendanceRecordWithContext | null>;
  correct(
    id: string,
    status: AttendanceStatus,
    reason: string,
    correctedAt: Date,
    tx?: TransactionClient,
  ): Promise<AttendanceRecordWithContext>;
  list(filter: AttendanceListFilter): Promise<Page<AttendanceRecordWithContext>>;
  summary(filter: AttendanceSummaryFilter): Promise<AttendanceSummary>;
}
