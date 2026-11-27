import { Inject, Injectable } from '@nestjs/common';
import type { Enrollment } from '@prisma/client';
import type { Page } from '../../../shared';
import {
  ENROLLMENT_REPOSITORY,
  type EnrollmentListFilter,
  type EnrollmentRepository,
} from '../domain/ports/enrollment.repository';

/** Listado paginado de matrículas. */
@Injectable()
export class ListEnrollmentsUseCase {
  constructor(@Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository) {}

  execute(filter: EnrollmentListFilter): Promise<Page<Enrollment>> {
    return this.enrollments.listEnrollments(filter);
  }
}
