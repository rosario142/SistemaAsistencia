import { Inject, Injectable } from '@nestjs/common';
import type { AttendanceStatus } from '@prisma/client';
import { CLOCK, NotFoundError, ValidationError, type Clock } from '../../../shared';
import { AuditService } from '../../audit/application/audit.service';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  ATTENDANCE_REPOSITORY,
  type AttendanceRecordWithContext,
  type AttendanceRepository,
} from '../domain/ports/attendance.repository';

/** Comando de corrección de un registro de asistencia. */
export interface CorrectAttendanceCommand {
  id: string;
  status: AttendanceStatus;
  reason: string;
}

/**
 * Corrige el estado de un registro, dejando constancia del valor anterior y
 * del nuevo en el log de auditoría (ADMIN / COORDINADOR_ACADEMICO).
 */
@Injectable()
export class CorrectAttendanceUseCase {
  constructor(
    @Inject(ATTENDANCE_REPOSITORY) private readonly attendance: AttendanceRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly audit: AuditService,
  ) {}

  async execute(
    command: CorrectAttendanceCommand,
    user: AuthUser,
  ): Promise<AttendanceRecordWithContext> {
    const reason = command.reason.trim();
    if (!reason) throw new ValidationError('La razón de la corrección es obligatoria');

    const before = await this.attendance.findById(command.id);
    if (!before) throw new NotFoundError('Registro de asistencia', command.id);

    const after = await this.attendance.correct(
      command.id,
      command.status,
      reason,
      this.clock.now(),
    );

    // El interceptor global excluye esta ruta: la auditoría se hace aquí.
    await this.audit.record({
      action: 'CORRECTED_ATTENDANCE',
      entityType: 'AttendanceRecord',
      entityId: after.id,
      before: toAuditSnapshot(before),
      after: toAuditSnapshot(after),
      userId: user.id,
    });

    return after;
  }
}

/** Convierte el registro a un objeto plano y serializable para el Json de auditoría. */
function toAuditSnapshot(record: AttendanceRecordWithContext): Record<string, unknown> {
  return {
    id: record.id,
    sessionId: record.sessionId,
    studentId: record.studentId,
    status: record.status,
    source: record.source,
    notes: record.notes,
    markedAt: record.markedAt.toISOString(),
    markedById: record.markedById,
    correctedAt: record.correctedAt?.toISOString() ?? null,
    correctionReason: record.correctionReason,
  };
}
