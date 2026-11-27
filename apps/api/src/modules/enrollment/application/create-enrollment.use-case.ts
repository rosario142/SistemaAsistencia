import { Inject, Injectable } from '@nestjs/common';
import type { Enrollment } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../../shared';
import {
  ENROLLMENT_REPOSITORY,
  type CreateEnrollmentData,
  type EnrollmentRepository,
} from '../domain/ports/enrollment.repository';

/** Alta de matrículas: valida estudiante, sección, duplicado y capacidad. */
@Injectable()
export class CreateEnrollmentUseCase {
  constructor(@Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository) {}

  async execute(dto: CreateEnrollmentData): Promise<Enrollment> {
    if (!(await this.enrollments.studentExists(dto.studentId))) {
      throw new NotFoundError('Estudiante', dto.studentId);
    }

    const section = await this.enrollments.findSection(dto.sectionId);
    if (!section) {
      throw new NotFoundError('Sección', dto.sectionId);
    }

    const existing = await this.enrollments.findEnrollment(dto.studentId, dto.sectionId);
    if (existing) {
      throw new ConflictError('El estudiante ya está matriculado en esta sección');
    }

    const activeCount = await this.enrollments.countActiveBySection(dto.sectionId);
    if (activeCount >= section.capacity) {
      throw new ConflictError('La sección alcanzó su capacidad');
    }

    return this.enrollments.createEnrollment(dto);
  }
}
