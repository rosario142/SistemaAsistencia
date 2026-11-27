import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Student } from '@prisma/client';

/** Forma HTTP de una ficha de estudiante. */
export class StudentResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'EST-001' })
  code: string;

  @ApiProperty({ example: 'Ana' })
  firstName: string;

  @ApiProperty({ example: 'Pérez' })
  lastName: string;

  @ApiProperty({ example: 'ana.perez@example.com' })
  email: string;

  @ApiPropertyOptional({ nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ nullable: true, description: 'Carrera asignada (id)' })
  careerId: string | null;

  @ApiProperty()
  createdAt: Date;
}

/** Convierte la entidad Prisma a la respuesta pública. */
export function toStudentResponse(student: Student): StudentResponse {
  return {
    id: student.id,
    code: student.code,
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    phone: student.phone,
    careerId: student.careerId,
    createdAt: student.createdAt,
  };
}
