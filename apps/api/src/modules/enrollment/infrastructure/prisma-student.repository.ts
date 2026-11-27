import { Injectable } from '@nestjs/common';
import type { Prisma, Student } from '@prisma/client';
import { Page, PrismaService } from '../../../shared';
import {
  type CreateStudentData,
  type StudentListFilter,
  type StudentRepository,
} from '../domain/ports/student.repository';

/** Implementación Prisma del puerto `StudentRepository`. */
@Injectable()
export class PrismaStudentRepository implements StudentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async careerExists(id: string): Promise<boolean> {
    const count = await this.prisma.career.count({ where: { id } });
    return count > 0;
  }

  findStudentByCode(code: string): Promise<Student | null> {
    return this.prisma.student.findUnique({ where: { code } });
  }

  findStudentByEmail(email: string): Promise<Student | null> {
    return this.prisma.student.findUnique({ where: { email } });
  }

  createStudent(data: CreateStudentData): Promise<Student> {
    return this.prisma.student.create({
      data: {
        code: data.code,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        ...(data.careerId ? { career: { connect: { id: data.careerId } } } : {}),
      },
    });
  }

  listStudents(filter: StudentListFilter): Promise<Page<Student>> {
    const q = filter.q?.trim();
    const where: Prisma.StudentWhereInput = {
      ...(q
        ? {
            OR: [
              { code: { contains: q, mode: 'insensitive' } },
              { firstName: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(filter.careerId ? { careerId: filter.careerId } : {}),
      // `Student` no tiene columna `active`: se deriva de las matrículas ACTIVE.
      ...(filter.active !== undefined
        ? { enrollments: filter.active ? { some: { status: 'ACTIVE' } } : { none: { status: 'ACTIVE' } } }
        : {}),
    };

    return Page.build(
      filter.page,
      filter.pageSize,
      (args) => this.prisma.student.findMany({ where, orderBy: { lastName: 'asc' }, ...args }),
      () => this.prisma.student.count({ where }),
    );
  }
}
