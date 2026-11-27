import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { JustificationStatus } from '@prisma/client';
import type { JustificationWithAttachments } from '../../domain/ports/justification.repository';

/** Adjunto expuesto en la respuesta (la URL apunta al endpoint de descarga). */
export class JustificationAttachmentResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fileName: string;

  @ApiProperty({ example: '/api/v1/justifications/attachments/clx123' })
  url: string;
}

/** Respuesta pública de una solicitud de justificación. */
export class JustificationResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  attendanceRecordId: string;

  @ApiProperty()
  studentId: string;

  @ApiProperty()
  reason: string;

  @ApiProperty({ enum: JustificationStatus })
  status: JustificationStatus;

  @ApiProperty()
  submittedAt: Date;

  @ApiPropertyOptional({ nullable: true })
  reviewedById: string | null;

  @ApiPropertyOptional({ nullable: true })
  reviewedAt: Date | null;

  @ApiProperty({ type: [JustificationAttachmentResponse] })
  attachments: JustificationAttachmentResponse[];
}

/** Convierte la entidad de dominio al contrato HTTP. */
export function toJustificationResponse(
  justification: JustificationWithAttachments,
): JustificationResponse {
  return {
    id: justification.id,
    attendanceRecordId: justification.attendanceRecordId,
    studentId: justification.studentId,
    reason: justification.reason,
    status: justification.status,
    submittedAt: justification.submittedAt,
    reviewedById: justification.reviewedById,
    reviewedAt: justification.reviewedAt,
    attachments: justification.attachments.map((attachment) => ({
      id: attachment.id,
      fileName: attachment.fileName,
      url: `/api/v1/justifications/attachments/${attachment.id}`,
    })),
  };
}
