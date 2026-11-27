import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttendanceSource, AttendanceStatus } from '@prisma/client';
import type {
  AttendanceRecordWithContext,
  AttendanceSummary,
} from '../../domain/ports/attendance.repository';

/** Registro de asistencia según el contrato HTTP. */
export class AttendanceRecordResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  sessionId: string;

  @ApiProperty()
  studentId: string;

  @ApiProperty({ enum: AttendanceStatus })
  status: AttendanceStatus;

  @ApiProperty({ enum: AttendanceSource })
  source: AttendanceSource;

  @ApiPropertyOptional({ nullable: true })
  notes: string | null;

  @ApiProperty()
  markedAt: Date;

  @ApiPropertyOptional({ nullable: true })
  markedById: string | null;

  @ApiPropertyOptional({ nullable: true })
  correctedAt: Date | null;
}

export function toAttendanceRecordResponse(
  record: AttendanceRecordWithContext,
): AttendanceRecordResponse {
  return {
    id: record.id,
    sessionId: record.sessionId,
    studentId: record.studentId,
    status: record.status,
    source: record.source,
    notes: record.notes,
    markedAt: record.markedAt,
    markedById: record.markedById,
    correctedAt: record.correctedAt,
  };
}

/** Contadores del marcado masivo. */
export class BulkMarkResponse {
  @ApiProperty({ description: 'Registros insertados' })
  created: number;

  @ApiProperty({ description: 'Registros actualizados' })
  updated: number;
}

/** Resumen de asistencia de un estudiante. */
export class AttendanceSummaryResponse {
  @ApiProperty() total: number;
  @ApiProperty() present: number;
  @ApiProperty() absent: number;
  @ApiProperty() justified: number;
  @ApiProperty() late: number;
  @ApiProperty({ description: 'Porcentaje de inasistencias (0–100, dos decimales)' })
  absenceRate: number;
}

export function toAttendanceSummaryResponse(summary: AttendanceSummary): AttendanceSummaryResponse {
  return {
    total: summary.total,
    present: summary.present,
    absent: summary.absent,
    justified: summary.justified,
    late: summary.late,
    absenceRate: summary.absenceRate,
  };
}
