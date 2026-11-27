import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared';
import {
  buildAttendanceDateRange,
  REPORT_REPOSITORY,
  type AttendanceBySectionReport,
  type ReportRepository,
} from '../domain/ports/report.repository';

export interface AttendanceBySectionCommand {
  sectionId: string;
  from: Date | string;
  to: Date | string;
}

/** Genera el reporte de asistencia agregado por fecha de una sección. */
@Injectable()
export class AttendanceBySectionUseCase {
  constructor(@Inject(REPORT_REPOSITORY) private readonly reports: ReportRepository) {}

  async execute(command: AttendanceBySectionCommand): Promise<AttendanceBySectionReport> {
    const report = await this.reports.getAttendanceBySection({
      sectionId: command.sectionId,
      ...buildAttendanceDateRange(command.from, command.to),
    });

    if (!report) {
      throw new NotFoundError('Sección', command.sectionId);
    }

    return report;
  }
}
