import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AlertSeverity } from '@prisma/client';
import {
  type AttendanceBySectionReport,
  type AttendanceBySectionRow,
  type ReportSection,
  type StudentRiskRow,
  type StudentSummary,
  type TeacherLoadRow,
  type TeacherSummary,
} from '../../domain/ports/report.repository';

export class ReportSectionResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'Sección 1' })
  name: string;

  @ApiProperty({ example: { name: 'Ingeniería de Requisitos' } })
  course: { name: string };
}

export class AttendanceBySectionRowResponse {
  @ApiProperty({ type: Date, example: '2026-03-09' })
  date: Date;

  @ApiProperty({ example: 25 })
  present: number;

  @ApiProperty({ example: 3 })
  absent: number;

  @ApiProperty({ example: 2 })
  justified: number;
}

export class AttendanceBySectionReportResponse {
  @ApiProperty({ type: ReportSectionResponse })
  section: ReportSectionResponse;

  @ApiProperty({ type: [AttendanceBySectionRowResponse] })
  rows: AttendanceBySectionRowResponse[];
}

export class ReportStudentResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'EST-001' })
  code: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional({ nullable: true })
  careerId: string | null;
}

export class StudentRiskRowResponse {
  @ApiProperty({ type: ReportStudentResponse })
  student: ReportStudentResponse;

  @ApiProperty({ example: 18.5, description: 'Porcentaje de inasistencias (0–100)' })
  absenceRate: number;

  @ApiProperty({ example: 42.5, description: 'Puntaje de riesgo (0–100)' })
  riskScore: number;

  @ApiProperty({ enum: AlertSeverity })
  level: AlertSeverity;
}

export class StudentRiskReportResponse {
  @ApiProperty({ type: [StudentRiskRowResponse] })
  rows: StudentRiskRowResponse[];
}

export class ReportTeacherResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  firstName: string;

  @ApiProperty()
  lastName: string;

  @ApiProperty()
  email: string;
}

export class TeacherLoadRowResponse {
  @ApiProperty({ type: ReportTeacherResponse })
  teacher: ReportTeacherResponse;

  @ApiProperty({ example: 3 })
  sections: number;

  @ApiProperty({ example: 78, description: 'Matrículas ACTIVE en las secciones del periodo' })
  students: number;
}

export class TeacherLoadReportResponse {
  @ApiProperty({ type: [TeacherLoadRowResponse] })
  rows: TeacherLoadRowResponse[];
}

/** Mapeadores de las formas de dominio a las respuestas documentadas del contrato. */
export function toAttendanceBySectionReportResponse(
  report: AttendanceBySectionReport,
): AttendanceBySectionReportResponse {
  return {
    section: toReportSectionResponse(report.section),
    rows: report.rows.map(toAttendanceBySectionRowResponse),
  };
}

export function toStudentRiskReportResponse(rows: StudentRiskRow[]): StudentRiskReportResponse {
  return {
    rows: rows.map((row) => ({
      student: toReportStudentResponse(row.student),
      absenceRate: row.absenceRate,
      riskScore: row.riskScore,
      level: row.level,
    })),
  };
}

export function toTeacherLoadReportResponse(rows: TeacherLoadRow[]): TeacherLoadReportResponse {
  return {
    rows: rows.map((row) => ({
      teacher: toReportTeacherResponse(row.teacher),
      sections: row.sections,
      students: row.students,
    })),
  };
}

function toReportSectionResponse(section: ReportSection): ReportSectionResponse {
  return { id: section.id, name: section.name, course: { name: section.course.name } };
}

function toAttendanceBySectionRowResponse(row: AttendanceBySectionRow): AttendanceBySectionRowResponse {
  return { date: row.date, present: row.present, absent: row.absent, justified: row.justified };
}

function toReportStudentResponse(student: StudentSummary): ReportStudentResponse {
  return {
    id: student.id,
    code: student.code,
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    careerId: student.careerId,
  };
}

function toReportTeacherResponse(teacher: TeacherSummary): ReportTeacherResponse {
  return {
    id: teacher.id,
    firstName: teacher.firstName,
    lastName: teacher.lastName,
    email: teacher.email,
  };
}
