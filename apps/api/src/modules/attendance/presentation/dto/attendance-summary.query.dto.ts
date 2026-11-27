import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

/** Parámetros de consulta del resumen de asistencia. */
export class AttendanceSummaryQueryDto {
  @ApiProperty({ description: 'Identificador del estudiante (ignorado si es ESTUDIANTE)' })
  @IsString()
  @IsNotEmpty()
  studentId: string;

  @ApiPropertyOptional({ description: 'Filtra las sesiones por periodo (session.section.termId)' })
  @IsOptional()
  @IsString()
  termId?: string;
}
