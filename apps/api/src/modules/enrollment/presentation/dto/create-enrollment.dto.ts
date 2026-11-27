import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

/** Cuerpo de alta de matrícula. */
export class CreateEnrollmentDto {
  @ApiProperty({ description: 'Estudiante a matricular (id)' })
  @IsString()
  @IsNotEmpty()
  studentId: string;

  @ApiProperty({ description: 'Sección en la que se matricula (id)' })
  @IsString()
  @IsNotEmpty()
  sectionId: string;
}
