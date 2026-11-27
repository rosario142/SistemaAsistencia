import { Inject, Injectable } from '@nestjs/common';
import type { AttendanceStatus } from '@prisma/client';
import { CLOCK, NotFoundError, ValidationError, type Clock } from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  ATTENDANCE_REPOSITORY,
  type AttendanceRepository,
  type BulkMarkResult,
} from '../domain/ports/attendance.repository';

/** Marca de un estudiante dentro del marcado masivo. */
export interface BulkMarkItemCommand {
  studentId: string;
  status: AttendanceStatus;
}

/** Comando de marcado masivo. */
export interface BulkMarkCommand {
  sessionId: string;
  marks: BulkMarkItemCommand[];
}

/** Valida todas las marcas y las persiste en una única transacción. */
@Injectable()
export class BulkMarkUseCase {
  constructor(
    @Inject(ATTENDANCE_REPOSITORY) private readonly attendance: AttendanceRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(command: BulkMarkCommand, user: AuthUser): Promise<BulkMarkResult> {
    const session = await this.attendance.findMarkSession(command.sessionId);
    if (!session) throw new NotFoundError('Sesión', command.sessionId);
    if (session.status !== 'IN_PROGRESS') {
      throw new ValidationError('La sesión debe estar IN_PROGRESS para marcar asistencia');
    }

    // Si un estudiante aparece repetido, prevalece su última marca.
    const statuses = new Map<string, AttendanceStatus>();
    for (const mark of command.marks) statuses.set(mark.studentId, mark.status);
    const studentIds = [...statuses.keys()];

    const existingStudents = new Set(await this.attendance.findExistingStudentIds(studentIds));
    const missingStudent = studentIds.find((studentId) => !existingStudents.has(studentId));
    if (missingStudent) throw new NotFoundError('Estudiante', missingStudent);

    const enrollments = await this.attendance.findActiveEnrollments(
      session.sectionId,
      studentIds,
    );
    const enrollmentsByStudent = new Map(enrollments.map((item) => [item.studentId, item.id]));
    const notEnrolled = studentIds.filter((studentId) => !enrollmentsByStudent.has(studentId));
    if (notEnrolled.length > 0) {
      throw new ValidationError(
        `Los estudiantes ${notEnrolled.join(', ')} no tienen una matrícula ACTIVA en la sección de la sesión`,
      );
    }

    const markedById = user.roles.some((role) => role !== 'ESTUDIANTE') ? user.id : undefined;
    const markedAt = this.clock.now();

    return this.attendance.bulkMark({
      sessionId: command.sessionId,
      marks: studentIds.map((studentId) => ({
        sessionId: command.sessionId,
        studentId,
        status: statuses.get(studentId) as AttendanceStatus,
        enrollmentId: enrollmentsByStudent.get(studentId) as string,
        markedById,
        markedAt,
      })),
    });
  }
}
