import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AttendanceSource, AttendanceStatus } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/** Cuerpo del marcado individual de asistencia. */
export class CreateAttendanceDto {
  @ApiProperty({ description: 'Identificador de la sesión en curso' })
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @ApiProperty({ description: 'Identificador del estudiante matriculado' })
  @IsString()
  @IsNotEmpty()
  studentId: string;

  @ApiProperty({ enum: AttendanceStatus, example: AttendanceStatus.PRESENT })
  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @ApiPropertyOptional({ enum: AttendanceSource, default: AttendanceSource.MANUAL })
  @IsOptional()
  @IsEnum(AttendanceSource)
  source?: AttendanceSource;

  @ApiPropertyOptional({ example: 'Presentación con retraso' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
