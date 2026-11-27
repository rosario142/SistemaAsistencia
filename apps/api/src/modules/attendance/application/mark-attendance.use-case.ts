import { Inject, Injectable } from '@nestjs/common';
import type { AttendanceSource, AttendanceStatus } from '@prisma/client';
import { CLOCK, NotFoundError, ValidationError, type Clock } from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  ATTENDANCE_REPOSITORY,
  type AttendanceRecordWithContext,
  type AttendanceRepository,
} from '../domain/ports/attendance.repository';

/** Comando de marcado individual de asistencia. */
export interface MarkAttendanceCommand {
  sessionId: string;
  studentId: string;
  status: AttendanceStatus;
  source?: AttendanceSource;
  notes?: string;
}

/** Marca (o actualiza) la asistencia de un estudiante en una sesión en curso. */
@Injectable()
export class MarkAttendanceUseCase {
  constructor(
    @Inject(ATTENDANCE_REPOSITORY) private readonly attendance: AttendanceRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: MarkAttendanceCommand,
    user: AuthUser,
  ): Promise<AttendanceRecordWithContext> {
    // La sesión debe existir y estar en curso para poder marcar.
    const session = await this.attendance.findMarkSession(command.sessionId);
    if (!session) throw new NotFoundError('Sesión', command.sessionId);
    if (session.status !== 'IN_PROGRESS') {
      throw new ValidationError('La sesión debe estar IN_PROGRESS para marcar asistencia');
    }

    // El estudiante debe existir y estar matriculado ACTIVO en la sección.
    const student = await this.attendance.findStudentById(command.studentId);
    if (!student) throw new NotFoundError('Estudiante', command.studentId);

    const enrollment = await this.attendance.findActiveEnrollment(
      session.sectionId,
      command.studentId,
    );
    if (!enrollment) {
      throw new ValidationError(
        'El estudiante no tiene una matrícula ACTIVA en la sección de la sesión',
      );
    }

    // Sólo el personal docente/administrativo queda como marcador del registro.
    const markedById = user.roles.some((role) => role !== 'ESTUDIANTE') ? user.id : undefined;

    return this.attendance.upsertMark({
      sessionId: command.sessionId,
      studentId: command.studentId,
      status: command.status,
      source: command.source,
      notes: command.notes?.trim() || undefined,
      enrollmentId: enrollment.id,
      markedById,
      markedAt: this.clock.now(),
    });
  }
}
