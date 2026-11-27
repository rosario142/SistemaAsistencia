import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/** Cuerpo de alta de ficha de estudiante. */
export class CreateStudentDto {
  @ApiProperty({ example: 'EST-001', description: 'Código único del estudiante' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code: string;

  @ApiProperty({ example: 'Ana' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Pérez' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'ana.perez@example.com', description: 'Email único del estudiante' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Carrera del estudiante (id), opcional' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  careerId?: string;
}
