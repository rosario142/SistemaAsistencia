import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AlertSeverity } from '@prisma/client';
import type { RiskAssessment } from '@prisma/client';

/** Forma HTTP de una evaluación de riesgo (usable en el reporte de riesgo). */
export class RiskAssessmentResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  evaluatedAt: Date;

  @ApiProperty({ example: 12 })
  totalSessions: number;

  @ApiProperty({ example: 4 })
  absences: number;

  @ApiProperty({ example: 1 })
  justifiedAbsences: number;

  @ApiProperty({ example: 33.33, description: 'Porcentaje de ausencias (0-100)' })
  absencesRate: number;

  @ApiProperty({ example: 33, description: 'Tasa de ausencias redondeada (0-100)' })
  riskScore: number;

  @ApiProperty({ enum: AlertSeverity })
  level: AlertSeverity;

  @ApiPropertyOptional({ nullable: true, description: 'Detalle del cálculo del riesgo' })
  factors: RiskAssessment['factors'];

  @ApiProperty({ example: 'student-1' })
  studentId: string;
}

/** Convierte la entidad Prisma a la respuesta del contrato. */
export function toRiskAssessmentResponse(assessment: RiskAssessment): RiskAssessmentResponse {
  return {
    id: assessment.id,
    evaluatedAt: assessment.evaluatedAt,
    totalSessions: assessment.totalSessions,
    absences: assessment.absences,
    justifiedAbsences: assessment.justifiedAbsences,
    absencesRate: assessment.absencesRate,
    riskScore: assessment.riskScore,
    level: assessment.level,
    factors: assessment.factors,
    studentId: assessment.studentId,
  };
}
