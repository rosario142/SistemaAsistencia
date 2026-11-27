import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsOptional, IsString } from 'class-validator';

/** Filtros obligatorios del reporte de asistencia por sección. */
export class AttendanceBySectionQueryDto {
  @ApiProperty({ description: 'Identificador de la sección' })
  @IsString()
  sectionId: string;

  @ApiProperty({ example: '2026-03-01', description: 'Fecha inicial inclusiva (ISO-8601)' })
  @Type(() => Date)
  @IsDate()
  from: Date;

  @ApiProperty({ example: '2026-03-31', description: 'Fecha final inclusiva (ISO-8601)' })
  @Type(() => Date)
  @IsDate()
  to: Date;
}

/** Filtro opcional del reporte de riesgo estudiantil. */
export class StudentRiskQueryDto {
  @ApiPropertyOptional({ description: 'Filtra los estudiantes por carrera' })
  @IsOptional()
  @IsString()
  careerId?: string;
}

/** Filtro obligatorio del reporte de carga docente. */
export class TeacherLoadQueryDto {
  @ApiProperty({ description: 'Identificador del periodo académico' })
  @IsString()
  termId: string;
}
