import { Injectable } from '@nestjs/common';
import type { Enrollment, Prisma, Section } from '@prisma/client';
import { Page, PrismaService } from '../../../shared';
import {
  type CreateEnrollmentData,
  type EnrollmentListFilter,
  type EnrollmentRepository,
} from '../domain/ports/enrollment.repository';

/** Implementación Prisma del puerto `EnrollmentRepository`. */
@Injectable()
export class PrismaEnrollmentRepository implements EnrollmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async studentExists(id: string): Promise<boolean> {
    const count = await this.prisma.student.count({ where: { id } });
    return count > 0;
  }

  findSection(id: string): Promise<Section | null> {
    return this.prisma.section.findUnique({ where: { id } });
  }

  findEnrollment(studentId: string, sectionId: string): Promise<Enrollment | null> {
    return this.prisma.enrollment.findUnique({
      where: { studentId_sectionId: { studentId, sectionId } },
    });
  }

  countActiveBySection(sectionId: string): Promise<number> {
    return this.prisma.enrollment.count({ where: { sectionId, status: 'ACTIVE' } });
  }

  createEnrollment(data: CreateEnrollmentData): Promise<Enrollment> {
    return this.prisma.enrollment.create({
      data: {
        status: 'ACTIVE',
        student: { connect: { id: data.studentId } },
        section: { connect: { id: data.sectionId } },
      },
    });
  }

  listEnrollments(filter: EnrollmentListFilter): Promise<Page<Enrollment>> {
    const where: Prisma.EnrollmentWhereInput = {
      ...(filter.sectionId ? { sectionId: filter.sectionId } : {}),
      ...(filter.studentId ? { studentId: filter.studentId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
    };

    return Page.build(
      filter.page,
      filter.pageSize,
      (args) => this.prisma.enrollment.findMany({ where, orderBy: { enrolledAt: 'desc' }, ...args }),
      () => this.prisma.enrollment.count({ where }),
    );
  }
}
