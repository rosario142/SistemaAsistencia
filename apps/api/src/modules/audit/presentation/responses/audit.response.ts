import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { AuditLog } from '@prisma/client';

/** Representación HTTP de una entrada del log de auditoría (RF-AU-02). */
export class AuditLogResponse {
  @ApiProperty()
  id: string;

  @ApiPropertyOptional({ nullable: true })
  userId: string | null;

  @ApiProperty({ example: 'CORRECTED_ATTENDANCE' })
  action: string;

  @ApiProperty({ example: 'AttendanceRecord' })
  entityType: string;

  @ApiPropertyOptional({ nullable: true })
  entityId: string | null;

  @ApiPropertyOptional({ nullable: true })
  before: unknown;

  @ApiPropertyOptional({ nullable: true })
  after: unknown;

  @ApiPropertyOptional({ nullable: true })
  ipAddress: string | null;

  @ApiPropertyOptional({ nullable: true })
  userAgent: string | null;

  @ApiProperty()
  createdAt: Date;
}

export function toAuditLogResponse(log: AuditLog): AuditLogResponse {
  return {
    id: log.id,
    userId: log.userId,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    before: log.before,
    after: log.after,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    createdAt: log.createdAt,
  };
}
