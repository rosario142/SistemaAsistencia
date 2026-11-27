import { Inject, Injectable } from '@nestjs/common';
import { Page } from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  ATTENDANCE_REPOSITORY,
  type AttendanceListFilter,
  type AttendanceRecordWithContext,
  type AttendanceRepository,
} from '../domain/ports/attendance.repository';

/** Listado paginado de registros; un ESTUDIANTE ve únicamente los suyos. */
@Injectable()
export class ListAttendanceUseCase {
  constructor(@Inject(ATTENDANCE_REPOSITORY) private readonly attendance: AttendanceRepository) {}

  async execute(filter: AttendanceListFilter, user: AuthUser): Promise<Page<AttendanceRecordWithContext>> {
    if (this.isStudent(user)) {
      // Se resuelve el Student por email; se conservan el resto de filtros.
      const studentId = await this.attendance.findStudentIdByEmail(user.email);
      if (!studentId) {
        return Page.from<AttendanceRecordWithContext>([], 0, filter.page, filter.pageSize);
      }
      return this.attendance.list({ ...filter, studentId });
    }

    return this.attendance.list(filter);
  }

  /**
   * Un ESTUDIANTE ve sólo sus registros, salvo que también tenga un rol con
   * privilegios de consulta (ADMIN, COORDINADOR_ACADEMICO o DOCENTE).
   */
  private isStudent(user: AuthUser): boolean {
    const privileged = user.roles.some(
      (role) => role === 'ADMIN' || role === 'COORDINADOR_ACADEMICO' || role === 'DOCENTE',
    );
    return !privileged && user.roles.includes('ESTUDIANTE');
  }
}
