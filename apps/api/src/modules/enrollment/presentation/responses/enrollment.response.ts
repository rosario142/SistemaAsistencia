import { ApiProperty } from '@nestjs/swagger';
import { EnrollmentStatus, type Enrollment } from '@prisma/client';

/** Forma HTTP de una matrícula. */
export class EnrollmentResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: EnrollmentStatus })
  status: EnrollmentStatus;

  @ApiProperty()
  enrolledAt: Date;

  @ApiProperty()
  studentId: string;

  @ApiProperty()
  sectionId: string;
}

/** Convierte la entidad Prisma a la respuesta pública. */
export function toEnrollmentResponse(enrollment: Enrollment): EnrollmentResponse {
  return {
    id: enrollment.id,
    status: enrollment.status,
    enrolledAt: enrollment.enrolledAt,
    studentId: enrollment.studentId,
    sectionId: enrollment.sectionId,
  };
}
