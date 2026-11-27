import { Inject, Injectable } from '@nestjs/common';
import type { AttendanceStatus } from '@prisma/client';
import {
  CLOCK,
  NotFoundError,
  TRANSACTION_RUNNER,
  ValidationError,
  type Clock,
  type TransactionRunner,
} from '../../../shared';
import { AuditService } from '../../audit/application/audit.service';
import type { AuditContext } from '../../audit/domain/ports/audit.repository';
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
 *
 * RNF-06: el cambio de estado y su auditoría se escriben en la MISMA
 * transacción; si falla la auditoría, se revierte la corrección.
 */
@Injectable()
export class CorrectAttendanceUseCase {
  constructor(
    @Inject(ATTENDANCE_REPOSITORY) private readonly attendance: AttendanceRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(TRANSACTION_RUNNER) private readonly txRunner: TransactionRunner,
    private readonly audit: AuditService,
  ) {}

  async execute(
    command: CorrectAttendanceCommand,
    user: AuthUser,
    context: AuditContext = {},
  ): Promise<AttendanceRecordWithContext> {
    const reason = command.reason.trim();
    if (!reason) throw new ValidationError('La razón de la corrección es obligatoria');

    return this.txRunner.run(async (tx) => {
      const before = await this.attendance.findById(command.id, tx);
      if (!before) throw new NotFoundError('Registro de asistencia', command.id);

      const after = await this.attendance.correct(
        command.id,
        command.status,
        reason,
        this.clock.now(),
        tx,
      );

      // El interceptor global excluye esta ruta: la auditoría se hace aquí,
      // dentro de la transacción y propagando errores (no degradación elegante).
      await this.audit.recordInTx(tx, {
        action: 'CORRECTED_ATTENDANCE',
        entityType: 'AttendanceRecord',
        entityId: after.id,
        before: toAuditSnapshot(before),
        after: toAuditSnapshot(after),
        userId: user.id,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });

      return after;
    });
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
