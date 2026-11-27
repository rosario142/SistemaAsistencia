import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '../../../../shared';

/** Filtros del listado paginado de estudiantes. */
export class ListStudentsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Búsqueda por código, nombre, apellido o email' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional({ description: 'Filtra por carrera (id)' })
  @IsOptional()
  @IsString()
  careerId?: string;

  @ApiPropertyOptional({
    description: 'Filtra por estudiantes con (true) o sin (false) matrícula ACTIVE',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  active?: boolean;
}
