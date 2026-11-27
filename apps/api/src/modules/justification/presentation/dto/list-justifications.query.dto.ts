import { ApiPropertyOptional } from '@nestjs/swagger';
import { JustificationStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../../shared';

/** Filtros del listado. `status` y `studentId` son exclusivos de directivos. */
export class ListJustificationsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: JustificationStatus })
  @IsOptional()
  @IsEnum(JustificationStatus)
  status?: JustificationStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  studentId?: string;
}
