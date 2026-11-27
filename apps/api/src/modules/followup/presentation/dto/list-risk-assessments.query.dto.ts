import { ApiPropertyOptional } from '@nestjs/swagger';
import { AlertSeverity } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../../shared';

/** Filtros opcionales del listado de evaluaciones de riesgo. */
export class ListRiskAssessmentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: AlertSeverity })
  @IsOptional()
  @IsEnum(AlertSeverity)
  level?: AlertSeverity;

  @ApiPropertyOptional({ example: 'student-1' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  studentId?: string;
}
