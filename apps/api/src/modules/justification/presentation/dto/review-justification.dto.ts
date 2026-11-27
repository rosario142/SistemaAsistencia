import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import type { JustificationDecision } from '../../domain/ports/justification.repository';

/** Decisiones aceptadas en la revisión. */
const REVIEW_DECISIONS = ['APPROVED', 'REJECTED'] as const;

export class ReviewJustificationDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'], example: 'APPROVED' })
  @IsIn([...REVIEW_DECISIONS])
  decision: JustificationDecision;

  @ApiPropertyOptional({ example: 'Documento de soporte validado' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  comment?: string;
}
