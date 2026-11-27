import { ApiProperty } from '@nestjs/swagger';
import { AttendanceStatus } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** Cuerpo de la corrección de un registro de asistencia. */
export class CorrectAttendanceDto {
  @ApiProperty({ enum: AttendanceStatus, description: 'Nuevo estado del registro' })
  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;

  @ApiProperty({ example: 'Error al marcar: el estudiante sí asistió' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  reason: string;
}
