import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { Page, PrismaService, type TransactionClient } from '../../../shared';
import {
  type AttendanceListFilter,
  type AttendanceRecordWithContext,
  type AttendanceRepository,
  type AttendanceSummary,
  type AttendanceSummaryFilter,
  type BulkMarkData,
  type BulkMarkResult,
  type CreateMarkData,
  type MarkSessionContext,
} from '../domain/ports/attendance.repository';

/** Include con el contexto necesario para las respuestas del contrato HTTP. */
const ATTENDANCE_INCLUDE = {
  session: {
    select: {
      id: true,
      date: true,
      sectionId: true,
      section: {
        select: {
          id: true,
          name: true,
          termId: true,
          course: { select: { name: true } },
        },
      },
    },
  },
  student: { select: { id: true, code: true, firstName: true, lastName: true } },
} satisfies Prisma.AttendanceRecordInclude;

/** Implementación Prisma del puerto `AttendanceRepository`. */
@Injectable()
export class PrismaAttendanceRepository implements AttendanceRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMarkSession(sessionId: string): Promise<MarkSessionContext | null> {
    return this.prisma.classSession.findUnique({
      where: { id: sessionId },
      select: { id: true, sectionId: true, status: true },
    });
  }

  findStudentById(studentId: string): Promise<{ id: string } | null> {
    return this.prisma.student.findUnique({ where: { id: studentId }, select: { id: true } });
  }

  findStudentIdByEmail(email: string): Promise<string | null> {
    return this.prisma.student
      .findUnique({ where: { email }, select: { id: true } })
      .then((student) => student?.id ?? null);
  }

  findActiveEnrollment(sectionId: string, studentId: string): Promise<{ id: string } | null> {
    return this.prisma.enrollment.findUnique({
      where: { studentId_sectionId: { studentId, sectionId } },
      select: { id: true, status: true },
    }).then((enrollment) => (enrollment?.status === 'ACTIVE' ? { id: enrollment.id } : null));
  }

  async findExistingStudentIds(studentIds: string[]): Promise<string[]> {
    const students = await this.prisma.student.findMany({
      where: { id: { in: studentIds } },
      select: { id: true },
    });
    return students.map((student) => student.id);
  }

  async findActiveEnrollments(
    sectionId: string,
    studentIds: string[],
  ): Promise<Array<{ id: string; studentId: string }>> {
    return this.prisma.enrollment.findMany({
      where: { sectionId, status: 'ACTIVE', studentId: { in: studentIds } },
      select: { id: true, studentId: true },
    });
  }

  upsertMark(data: CreateMarkData): Promise<AttendanceRecordWithContext> {
    const values = this.markValues(data);
    return this.prisma.attendanceRecord.upsert({
      where: { sessionId_studentId: { sessionId: data.sessionId, studentId: data.studentId } },
      create: values,
      update: values,
      include: ATTENDANCE_INCLUDE,
    });
  }

  async bulkMark(data: BulkMarkData): Promise<BulkMarkResult> {
    // Todas las escrituras se ejecutan en la MISMA transacción.
    return this.prisma.$transaction(async (tx) => {
      let created = 0;
      let updated = 0;

      for (const mark of data.marks) {
        const values = this.markValues(mark);
        const existing = await tx.attendanceRecord.findUnique({
          where: { sessionId_studentId: { sessionId: mark.sessionId, studentId: mark.studentId } },
          select: { id: true },
        });

        if (existing) {
          await tx.attendanceRecord.update({ where: { id: existing.id }, data: values });
          updated += 1;
        } else {
          await tx.attendanceRecord.create({ data: values });
          created += 1;
        }
      }

      return { created, updated };
    });
  }

  findById(
    id: string,
    tx?: TransactionClient,
  ): Promise<AttendanceRecordWithContext | null> {
    const db = tx ?? this.prisma;
    return db.attendanceRecord.findUnique({ where: { id }, include: ATTENDANCE_INCLUDE });
  }

  correct(
    id: string,
    status: CreateMarkData['status'],
    reason: string,
    correctedAt: Date,
    tx?: TransactionClient,
  ): Promise<AttendanceRecordWithContext> {
    const db = tx ?? this.prisma;
    return db.attendanceRecord.update({
      where: { id },
      data: { status, correctionReason: reason, correctedAt },
      include: ATTENDANCE_INCLUDE,
    });
  }

  list(filter: AttendanceListFilter): Promise<Page<AttendanceRecordWithContext>> {
    const where: Prisma.AttendanceRecordWhereInput = {
      ...(filter.sessionId ? { sessionId: filter.sessionId } : {}),
      ...(filter.studentId ? { studentId: filter.studentId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
    };

    return Page.build(
      filter.page,
      filter.pageSize,
      (args) =>
        this.prisma.attendanceRecord.findMany({
          where,
          include: ATTENDANCE_INCLUDE,
          orderBy: [{ markedAt: 'desc' }],
          ...args,
        }),
      () => this.prisma.attendanceRecord.count({ where }),
    );
  }

  async summary(filter: AttendanceSummaryFilter): Promise<AttendanceSummary> {
    const where: Prisma.AttendanceRecordWhereInput = {
      studentId: filter.studentId,
      // El termId se aplica a través de session.section.termId.
      ...(filter.termId ? { session: { section: { termId: filter.termId } } } : {}),
    };

    const grouped = await this.prisma.attendanceRecord.groupBy({
      by: ['status'],
      where,
      _count: { status: true },
    });

    const counts = new Map(grouped.map((row) => [row.status, row._count.status]));
    const total = grouped.reduce((sum, row) => sum + row._count.status, 0);
    const absent = counts.get('ABSENT') ?? 0;

    return {
      total,
      present: counts.get('PRESENT') ?? 0,
      absent,
      // `EXCUSED` también es una falta justificada; el contrato HTTP sólo
      // expone `justified`, así que se agrega aquí para que la suma de
      // categorías coincida con `total`.
      justified: (counts.get('JUSTIFIED') ?? 0) + (counts.get('EXCUSED') ?? 0),
      late: counts.get('LATE') ?? 0,
      // Tasa de inasistencia en porcentaje con dos decimales.
      absenceRate: total === 0 ? 0 : Math.round((absent / total) * 10_000) / 100,
    };
  }

  /** Valores comunes de creación y actualización de un marcado (upsert). */
  private markValues(data: CreateMarkData) {
    return {
      sessionId: data.sessionId,
      studentId: data.studentId,
      status: data.status,
      source: data.source ?? 'MANUAL',
      notes: data.notes,
      enrollmentId: data.enrollmentId,
      markedById: data.markedById,
      markedAt: data.markedAt,
    };
  }
}
