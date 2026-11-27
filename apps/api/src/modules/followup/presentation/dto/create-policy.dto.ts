import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

/** Body de alta de política de asistencia. */
export class CreatePolicyDto {
  @ApiProperty({ example: 'Asistencia mínima 75%' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 3, description: 'Número máximo de ausencias permitidas' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  maxAbsences: number;

  @ApiProperty({ example: 25, description: 'Porcentaje de ausencias que dispara la alerta (0-100)' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  absencePercentageThreshold: number;

  @ApiProperty({ example: 10, description: 'Tolerancia en minutos para registrar tardanzas' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  toleranceMinutes: number;

  @ApiPropertyOptional({ example: 'career-1', description: 'Si se omite, la política es global' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  careerId?: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
