import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, ValidationError } from '../../../shared';
import {
  buildAttendanceDateRange,
  PDF_ATTENDANCE_EXPORTER,
  REPORT_REPOSITORY,
  XLSX_ATTENDANCE_EXPORTER,
  type AttendanceExportFormat,
  type AttendanceExporter,
  type ReportRepository,
} from '../domain/ports/report.repository';

export interface ExportAttendanceCommand {
  sectionId: string;
  from: Date | string;
  to: Date | string;
  format: AttendanceExportFormat;
}

/** Obtiene el reporte validado y lo delega al exportador del formato pedido. */
@Injectable()
export class ExportAttendanceUseCase {
  constructor(
    @Inject(REPORT_REPOSITORY) private readonly reports: ReportRepository,
    @Inject(XLSX_ATTENDANCE_EXPORTER) private readonly xlsxExporter: AttendanceExporter,
    @Inject(PDF_ATTENDANCE_EXPORTER) private readonly pdfExporter: AttendanceExporter,
  ) {}

  async execute(command: ExportAttendanceCommand): Promise<Buffer> {
    if (command.format !== 'xlsx' && command.format !== 'pdf') {
      throw new ValidationError(`Formato de exportación no soportado: ${String(command.format)}`);
    }

    const report = await this.reports.getAttendanceBySection({
      sectionId: command.sectionId,
      ...buildAttendanceDateRange(command.from, command.to),
    });

    if (!report) {
      throw new NotFoundError('Sección', command.sectionId);
    }

    const exporter = command.format === 'pdf' ? this.pdfExporter : this.xlsxExporter;
    return exporter.export(report);
  }
}
