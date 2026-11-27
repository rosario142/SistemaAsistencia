import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * Campos de texto del formulario multipart. Los archivos llegan por separado
 * en `attachments[]` mediante `@UploadedFiles()`.
 */
export class SubmitJustificationDto {
  @ApiProperty({ example: 'clky6h8zv0000abc123def456' })
  @IsString()
  @IsNotEmpty()
  attendanceRecordId: string;

  @ApiProperty({ example: 'Inasistencia por enfermedad' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  reason: string;
}
