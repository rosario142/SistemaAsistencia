import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../../shared';
import {
  type AttendanceBySectionReport,
  type AttendanceBySectionRow,
  type AttendanceReportFilter,
  type ReportRepository,
  type StudentRiskFilter,
  type StudentRiskRow,
  type TeacherLoadFilter,
  type TeacherLoadRow,
} from '../domain/ports/report.repository';

/** Implementación Prisma del puerto `ReportRepository`. */
@Injectable()
export class PrismaReportRepository implements ReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Clave estable de una fecha de sesión (`DateTime @db.Date`) para agrupar. */
  private dateKey(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  /**
   * Construye una fila vacía para una fecha. Se usa tanto para las sesiones
   * sin registros como para registros huérfanos (defensivo).
   */
  private emptyRow(date: Date): AttendanceBySectionRow {
    return { date, present: 0, absent: 0, justified: 0 };
  }

  async getAttendanceBySection(filter: AttendanceReportFilter): Promise<AttendanceBySectionReport | null> {
    const section = await this.prisma.section.findUnique({
      where: { id: filter.sectionId },
      select: { id: true, name: true, course: { select: { name: true } } },
    });

    if (!section) {
      return null;
    }

    const sessionWhere: Prisma.ClassSessionWhereInput = {
      sectionId: filter.sectionId,
      date: { gte: filter.from, lte: filter.to },
    };

    // Recuperamos las fechas de sesión (incluso sin asistencia) y los registros
    // para reducirlos en memoria por fecha y estado.
    const [sessions, records] = await Promise.all([
      this.prisma.classSession.findMany({
        where: sessionWhere,
        select: { date: true },
        orderBy: { date: 'asc' },
      }),
      this.prisma.attendanceRecord.findMany({
        where: { session: sessionWhere },
        select: { status: true, session: { select: { date: true } } },
      }),
    ]);

    const rows = new Map<string, AttendanceBySectionRow>();
    for (const session of sessions) {
      const key = this.dateKey(session.date);
      if (!rows.has(key)) {
        rows.set(key, this.emptyRow(session.date));
      }
    }

    for (const record of records) {
      const key = this.dateKey(record.session.date);
      const row = rows.get(key) ?? this.emptyRow(record.session.date);
      // LATE cuenta como presente; EXCUSED se agrupa con JUSTIFIED.
      if (record.status === 'PRESENT' || record.status === 'LATE') {
        row.present += 1;
      } else if (record.status === 'JUSTIFIED' || record.status === 'EXCUSED') {
        row.justified += 1;
      } else {
        row.absent += 1;
      }
      rows.set(key, row);
    }

    return {
      section,
      rows: [...rows.values()].sort((a, b) => a.date.getTime() - b.date.getTime()),
    };
  }

  async getStudentRisk(filter: StudentRiskFilter): Promise<StudentRiskRow[]> {
    // Ordenamos por fecha de evaluación descendente y conservamos sólo la
    // primera evaluación de cada estudiante.
    const assessments = await this.prisma.riskAssessment.findMany({
      where: filter.careerId ? { student: { careerId: filter.careerId } } : undefined,
      select: {
        studentId: true,
        absencesRate: true,
        riskScore: true,
        level: true,
        student: {
          select: {
            id: true,
            code: true,
            firstName: true,
            lastName: true,
            email: true,
            careerId: true,
          },
        },
      },
      orderBy: [{ evaluatedAt: 'desc' }, { studentId: 'asc' }],
    });

    const latestByStudent = new Map<string, StudentRiskRow>();
    for (const assessment of assessments) {
      if (latestByStudent.has(assessment.studentId)) {
        continue;
      }
      latestByStudent.set(assessment.studentId, {
        student: assessment.student,
        absenceRate: assessment.absencesRate,
        riskScore: assessment.riskScore,
        level: assessment.level,
      });
    }

    return [...latestByStudent.values()];
  }

  async getTeacherLoad(filter: TeacherLoadFilter): Promise<TeacherLoadRow[]> {
    const sections = await this.prisma.section.findMany({
      where: { termId: filter.termId, teacherId: { not: null } },
      select: {
        id: true,
        teacher: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    // Matrículas ACTIVE del periodo; se agrupan por sección y se deduplican
    // por docente para no contar dos veces al mismo estudiante.
    const enrollments = await this.prisma.enrollment.findMany({
      where: { status: 'ACTIVE', section: { termId: filter.termId } },
      select: { sectionId: true, studentId: true },
    });
    const studentsBySection = new Map<string, Set<string>>();
    for (const enrollment of enrollments) {
      const students = studentsBySection.get(enrollment.sectionId) ?? new Set<string>();
      students.add(enrollment.studentId);
      studentsBySection.set(enrollment.sectionId, students);
    }
    const studentsByTeacher = new Map<string, Set<string>>();

    const byTeacher = new Map<string, TeacherLoadRow>();
    for (const section of sections) {
      // Las secciones sin docente asignado no generan fila de carga docente.
      if (!section.teacher) {
        continue;
      }

      const teacherId = section.teacher.id;
      const row =
        byTeacher.get(teacherId) ??
        { teacher: section.teacher, sections: 0, students: 0 };

      row.sections += 1;
      const teacherStudents = studentsByTeacher.get(teacherId) ?? new Set<string>();
      for (const studentId of studentsBySection.get(section.id) ?? []) {
        teacherStudents.add(studentId);
      }
      studentsByTeacher.set(teacherId, teacherStudents);
      row.students = teacherStudents.size;
      byTeacher.set(teacherId, row);
    }

    return [...byTeacher.values()];
  }
}
