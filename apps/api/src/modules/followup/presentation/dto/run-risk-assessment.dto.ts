import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** Ejecución manual de la evaluación de riesgo; sin IDs se evalúan todos los activos. */
export class RunRiskAssessmentDto {
  @ApiPropertyOptional({
    type: [String],
    example: ['student-1', 'student-2'],
    description: 'Estudiantes a evaluar. Si se omite, todos los matriculados ACTIVE.',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  studentIds?: string[];
}
