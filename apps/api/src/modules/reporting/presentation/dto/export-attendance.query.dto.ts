import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { AttendanceBySectionQueryDto } from './report.query.dto';

/** Formatos permitidos para la exportación de asistencia. */
export enum ExportFormat {
  XLSX = 'xlsx',
  PDF = 'pdf',
}

/** Filtros del reporte de asistencia descargable. */
export class ExportAttendanceQueryDto extends AttendanceBySectionQueryDto {
  @ApiProperty({ enum: ExportFormat, example: ExportFormat.XLSX })
  @IsEnum(ExportFormat)
  format: ExportFormat;
}
