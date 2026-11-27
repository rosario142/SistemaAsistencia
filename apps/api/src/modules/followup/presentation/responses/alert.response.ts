import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AlertSeverity, AlertStatus } from '@prisma/client';
import type { Alert } from '@prisma/client';

/** Forma HTTP de una alerta de seguimiento. */
export class AlertResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'POLICY_VIOLATION' })
  type: string;

  @ApiProperty({ enum: AlertSeverity })
  severity: AlertSeverity;

  @ApiProperty({ enum: AlertStatus })
  status: AlertStatus;

  @ApiProperty()
  message: string;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ nullable: true })
  acknowledgedAt: Date | null;

  @ApiPropertyOptional({ nullable: true })
  resolvedAt: Date | null;

  @ApiPropertyOptional({ nullable: true, example: 'student-1' })
  studentId: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'section-1' })
  sectionId: string | null;

  @ApiPropertyOptional({ nullable: true, example: 'policy-1' })
  policyId: string | null;
}

/** Convierte la entidad Prisma a la respuesta del contrato. */
export function toAlertResponse(alert: Alert): AlertResponse {
  return {
    id: alert.id,
    type: alert.type,
    severity: alert.severity,
    status: alert.status,
    message: alert.message,
    createdAt: alert.createdAt,
    acknowledgedAt: alert.acknowledgedAt,
    resolvedAt: alert.resolvedAt,
    studentId: alert.studentId,
    sectionId: alert.sectionId,
    policyId: alert.policyId,
  };
}
