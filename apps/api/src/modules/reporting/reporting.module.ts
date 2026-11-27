import { Module } from '@nestjs/common';
import { AttendanceBySectionUseCase } from './application/attendance-by-section.use-case';
import { ExportAttendanceUseCase } from './application/export-attendance.use-case';
import { StudentRiskUseCase } from './application/student-risk.use-case';
import { TeacherLoadUseCase } from './application/teacher-load.use-case';
import {
  PDF_ATTENDANCE_EXPORTER,
  REPORT_REPOSITORY,
  XLSX_ATTENDANCE_EXPORTER,
} from './domain/ports/report.repository';
import { PdfAttendanceExporter } from './infrastructure/pdf-exporter';
import { PrismaReportRepository } from './infrastructure/prisma-report.repository';
import { XlsxAttendanceExporter } from './infrastructure/xlsx-exporter';
import { ReportsController } from './presentation/reports.controller';

/**
 * Módulo de reportes: asistencia por sección, riesgo estudiantil, carga
 * docente y exportación XLSX/PDF. `PrismaModule` y `SharedModule` son globales.
 */
@Module({
  controllers: [ReportsController],
  providers: [
    { provide: REPORT_REPOSITORY, useClass: PrismaReportRepository },
    { provide: XLSX_ATTENDANCE_EXPORTER, useClass: XlsxAttendanceExporter },
    { provide: PDF_ATTENDANCE_EXPORTER, useClass: PdfAttendanceExporter },
    AttendanceBySectionUseCase,
    StudentRiskUseCase,
    TeacherLoadUseCase,
    ExportAttendanceUseCase,
  ],
})
export class ReportingModule {}
