import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { AttendancePolicy } from '@prisma/client';

/** Forma HTTP de una política de asistencia. */
export class PolicyResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'Asistencia mínima 75%' })
  name: string;

  @ApiProperty({ example: 3 })
  maxAbsences: number;

  @ApiProperty({ example: 25, description: 'Porcentaje que dispara la alerta' })
  absencePercentageThreshold: number;

  @ApiProperty({ example: 10 })
  toleranceMinutes: number;

  @ApiProperty({ example: true })
  active: boolean;

  @ApiPropertyOptional({ nullable: true, example: 'career-1', description: 'Null = política global' })
  careerId: string | null;

  @ApiProperty()
  createdAt: Date;
}

/** Convierte la entidad Prisma a la respuesta del contrato. */
export function toPolicyResponse(policy: AttendancePolicy): PolicyResponse {
  return {
    id: policy.id,
    name: policy.name,
    maxAbsences: policy.maxAbsences,
    absencePercentageThreshold: policy.absencePercentageThreshold,
    toleranceMinutes: policy.toleranceMinutes,
    active: policy.active,
    careerId: policy.careerId,
    createdAt: policy.createdAt,
  };
}
