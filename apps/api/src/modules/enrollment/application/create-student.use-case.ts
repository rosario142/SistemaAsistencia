import { Inject, Injectable } from '@nestjs/common';
import type { Student } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../../shared';
import {
  STUDENT_REPOSITORY,
  type CreateStudentData,
  type StudentRepository,
} from '../domain/ports/student.repository';

/** Alta de fichas de estudiante: valida código/email únicos y carrera opcional. */
@Injectable()
export class CreateStudentUseCase {
  constructor(@Inject(STUDENT_REPOSITORY) private readonly students: StudentRepository) {}

  async execute(dto: CreateStudentData): Promise<Student> {
    const code = dto.code.trim();
    const email = dto.email.trim();

    if (await this.students.findStudentByCode(code)) {
      throw new ConflictError(`Ya existe un estudiante con el código '${code}'`);
    }
    if (await this.students.findStudentByEmail(email)) {
      throw new ConflictError(`Ya existe un estudiante con el email '${email}'`);
    }
    if (dto.careerId && !(await this.students.careerExists(dto.careerId))) {
      throw new NotFoundError('Carrera', dto.careerId);
    }

    return this.students.createStudent({
      code,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      email,
      careerId: dto.careerId,
    });
  }
}
