import { Module } from '@nestjs/common';
import { CreateEnrollmentUseCase } from './application/create-enrollment.use-case';
import { CreateStudentUseCase } from './application/create-student.use-case';
import { ListEnrollmentsUseCase } from './application/list-enrollments.use-case';
import { ListStudentsUseCase } from './application/list-students.use-case';
import { ENROLLMENT_REPOSITORY } from './domain/ports/enrollment.repository';
import { STUDENT_REPOSITORY } from './domain/ports/student.repository';
import { PrismaEnrollmentRepository } from './infrastructure/prisma-enrollment.repository';
import { PrismaStudentRepository } from './infrastructure/prisma-student.repository';
import { EnrollmentsController } from './presentation/enrollments.controller';
import { StudentsController } from './presentation/students.controller';

/**
 * Módulo de matrícula: fichas de estudiantes e inscripción en secciones.
 * `PrismaModule` y `SharedModule` son globales.
 */
@Module({
  controllers: [StudentsController, EnrollmentsController],
  providers: [
    { provide: STUDENT_REPOSITORY, useClass: PrismaStudentRepository },
    { provide: ENROLLMENT_REPOSITORY, useClass: PrismaEnrollmentRepository },
    CreateStudentUseCase,
    ListStudentsUseCase,
    CreateEnrollmentUseCase,
    ListEnrollmentsUseCase,
  ],
})
export class EnrollmentModule {}
