import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  ATTENDANCE_REPOSITORY,
  type AttendanceRepository,
  type AttendanceSummary,
} from '../domain/ports/attendance.repository';

/** Parámetros del resumen de asistencia. */
export interface AttendanceSummaryQuery {
  studentId: string;
  termId?: string;
}

/** Resumen en ceros para estudiantes sin registros (o sin Student asociado). */
const EMPTY_SUMMARY: AttendanceSummary = {
  total: 0,
  present: 0,
  absent: 0,
  justified: 0,
  late: 0,
  absenceRate: 0,
};

/** Calcula el resumen; un ESTUDIANTE sólo puede consultar el suyo. */
@Injectable()
export class AttendanceSummaryUseCase {
  constructor(@Inject(ATTENDANCE_REPOSITORY) private readonly attendance: AttendanceRepository) {}

  async execute(query: AttendanceSummaryQuery, user: AuthUser): Promise<AttendanceSummary> {
    if (this.isStudentOnly(user)) {
      const studentId = await this.attendance.findStudentIdByEmail(user.email);
      if (!studentId) return EMPTY_SUMMARY;
      // Se ignora el studentId recibido: se fuerza el del usuario autenticado.
      return this.attendance.summary({ studentId, termId: query.termId });
    }

    return this.attendance.summary({ studentId: query.studentId, termId: query.termId });
  }

  /** Verdadero sólo si el usuario tiene exclusivamente el rol ESTUDIANTE. */
  private isStudentOnly(user: AuthUser): boolean {
    return user.roles.length > 0 && user.roles.every((role) => role === 'ESTUDIANTE');
  }
}
