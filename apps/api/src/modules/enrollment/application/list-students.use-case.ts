import { Inject, Injectable } from '@nestjs/common';
import type { Student } from '@prisma/client';
import type { Page } from '../../../shared';
import {
  STUDENT_REPOSITORY,
  type StudentListFilter,
  type StudentRepository,
} from '../domain/ports/student.repository';

/** Listado paginado de estudiantes. */
@Injectable()
export class ListStudentsUseCase {
  constructor(@Inject(STUDENT_REPOSITORY) private readonly students: StudentRepository) {}

  execute(filter: StudentListFilter): Promise<Page<Student>> {
    return this.students.listStudents(filter);
  }
}
