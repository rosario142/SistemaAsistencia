import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../../shared';

export class ListAuditQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'AttendanceRecord' })
  @IsOptional()
  @IsString()
  entityType?: string;

  @ApiPropertyOptional({ description: 'Filtra por id de usuario' })
  @IsOptional()
  @IsString()
  userId?: string;
}
