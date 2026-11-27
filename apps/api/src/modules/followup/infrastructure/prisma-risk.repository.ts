import { Injectable } from '@nestjs/common';
import type { Alert, Prisma, RiskAssessment } from '@prisma/client';
import { Page, PrismaService } from '../../../shared';
import type { CreateAlertData } from '../domain/ports/alert.repository';
import {
  type RiskAssessmentData,
  type RiskAssessmentListFilter,
  type RiskEvaluationWriteResult,
  type RiskRepository,
  type SectionAttendanceSnapshot,
  type StudentAttendanceSnapshot,
} from '../domain/ports/risk.repository';

/** Implementación Prisma del puerto `RiskRepository`. */
@Injectable()
export class PrismaRiskRepository implements RiskRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listCandidateStudentIds(studentIds?: string[]): Promise<string[]> {
    if (studentIds) {
      const ids = [...new Set(studentIds.map((id) => id.trim()).filter(Boolean))];
      if (ids.length === 0) return [];
      const students = await this.prisma.student.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      });
      return students.map((student) => student.id);
    }

    const enrollments = await this.prisma.enrollment.findMany({
      where: { status: 'ACTIVE' },
      select: { studentId: true },
      distinct: ['studentId'],
    });
    return enrollments.map((enrollment) => enrollment.studentId);
  }

  async findAttendanceSnapshot(studentId: string): Promise<StudentAttendanceSnapshot | null> {
    const [student, enrollments] = await Promise.all([
      this.prisma.student.findUnique({ where: { id: studentId }, select: { careerId: true } }),
      this.prisma.enrollment.findMany({
        where: { studentId, status: 'ACTIVE' },
        select: { sectionId: true },
      }),
    ]);
    if (!student) return null;

    const sectionIds = [...new Set(enrollments.map((enrollment) => enrollment.sectionId))];
    const emptySections: SectionAttendanceSnapshot[] = sectionIds.map((sectionId) => ({
      sectionId,
      totalSessions: 0,
      absences: 0,
      justifiedAbsences: 0,
    }));

    if (sectionIds.length === 0) {
      return {
        studentId,
        careerId: student.careerId,
        totalSessions: 0,
        absences: 0,
        justifiedAbsences: 0,
        sections: emptySections,
      };
    }

    // Sólo sesiones cerradas: las programadas/en curso no computan aún.
    const sessions = await this.prisma.classSession.findMany({
      where: { status: 'CLOSED', sectionId: { in: sectionIds } },
      select: { id: true, sectionId: true },
    });
    const records = sessions.length
      ? await this.prisma.attendanceRecord.findMany({
          where: { studentId, sessionId: { in: sessions.map((session) => session.id) } },
          select: { sessionId: true, status: true },
        })
      : [];

    const sessionToSection = new Map<string, string>(
      sessions.map((session) => [session.id, session.sectionId]),
    );
    const bySection = new Map<string, SectionAttendanceSnapshot>(
      emptySections.map((section) => [section.sectionId, { ...section }]),
    );

    for (const session of sessions) {
      const section = bySection.get(session.sectionId);
      if (section) section.totalSessions += 1;
    }

    for (const record of records) {
      const sectionId = sessionToSection.get(record.sessionId);
      if (!sectionId) continue;
      const section = bySection.get(sectionId);
      if (!section) continue;
      if (record.status === 'ABSENT') section.absences += 1;
      if (record.status === 'JUSTIFIED') section.justifiedAbsences += 1;
    }

    const sections = [...bySection.values()];
    return {
      studentId,
      careerId: student.careerId,
      totalSessions: sessions.length,
      absences: sections.reduce((sum, section) => sum + section.absences, 0),
      justifiedAbsences: sections.reduce((sum, section) => sum + section.justifiedAbsences, 0),
      sections,
    };
  }

  listRiskAssessments(filter: RiskAssessmentListFilter): Promise<Page<RiskAssessment>> {
    const where: Prisma.RiskAssessmentWhereInput = {
      ...(filter.level ? { level: filter.level } : {}),
      ...(filter.studentId ? { studentId: filter.studentId } : {}),
    };

    return Page.build(
      filter.page,
      filter.pageSize,
      (args) => this.prisma.riskAssessment.findMany({ where, orderBy: { evaluatedAt: 'desc' }, ...args }),
      () => this.prisma.riskAssessment.count({ where }),
    );
  }

  saveEvaluation(
    data: RiskAssessmentData,
    alerts: CreateAlertData[],
  ): Promise<RiskEvaluationWriteResult> {
    // Evaluación + alertas quedan dentro de la misma transacción por estudiante.
    return this.prisma.$transaction(async (tx) => {
      const assessment = await tx.riskAssessment.create({
        data: {
          student: { connect: { id: data.studentId } },
          evaluatedAt: data.evaluatedAt,
          totalSessions: data.totalSessions,
          absences: data.absences,
          justifiedAbsences: data.justifiedAbsences,
          absencesRate: data.absencesRate,
          riskScore: data.riskScore,
          level: data.level,
          factors: this.toJson(data.factors),
        },
      });

      const created: Alert[] = [];
      for (const alert of alerts) {
        if (alert.studentId && alert.policyId) {
          const duplicate = await tx.alert.findFirst({
            where: {
              studentId: alert.studentId,
              policyId: alert.policyId,
              status: { in: ['OPEN', 'ACKNOWLEDGED'] },
            },
            select: { id: true },
          });
          if (duplicate) continue;
        }

        created.push(
          await tx.alert.create({
            data: {
              type: alert.type,
              severity: alert.severity,
              status: alert.status ?? 'OPEN',
              message: alert.message,
              createdAt: alert.createdAt,
              studentId: alert.studentId,
              sectionId: alert.sectionId,
              policyId: alert.policyId,
            },
          }),
        );
      }

      return { assessment, alerts: created, alertsCreated: created.length };
    });
  }

  /** Convierte los factores del cálculo a JSON válido para Prisma. */
  private toJson(value: unknown): Prisma.InputJsonValue | undefined {
    if (value === undefined || value === null) return undefined;
    try {
      return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
    } catch {
      return undefined;
    }
  }
}
