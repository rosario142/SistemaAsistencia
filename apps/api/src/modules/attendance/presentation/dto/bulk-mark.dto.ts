import { ApiProperty } from '@nestjs/swagger';
import { AttendanceStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsEnum,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';

/** Una marca dentro del lote. */
export class BulkMarkItemDto {
  @ApiProperty({ description: 'Identificador del estudiante matriculado' })
  @IsString()
  @IsNotEmpty()
  studentId: string;

  @ApiProperty({ enum: AttendanceStatus, example: AttendanceStatus.PRESENT })
  @IsEnum(AttendanceStatus)
  status: AttendanceStatus;
}

/** Cuerpo del marcado masivo de asistencia. */
export class BulkMarkDto {
  @ApiProperty({ description: 'Identificador de la sesión en curso' })
  @IsString()
  @IsNotEmpty()
  sessionId: string;

  @ApiProperty({ type: [BulkMarkItemDto] })
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => BulkMarkItemDto)
  marks: BulkMarkItemDto[];
}
