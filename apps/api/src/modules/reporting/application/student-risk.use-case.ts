import { Inject, Injectable } from '@nestjs/common';
import { REPORT_REPOSITORY, type ReportRepository, type StudentRiskRow } from '../domain/ports/report.repository';

export interface StudentRiskCommand {
  careerId?: string;
}

/**
 * Devuelve la última evaluación de riesgo de cada estudiante.
 * El filtro por carrera es opcional.
 */
@Injectable()
export class StudentRiskUseCase {
  constructor(@Inject(REPORT_REPOSITORY) private readonly reports: ReportRepository) {}

  execute(command: StudentRiskCommand = {}): Promise<StudentRiskRow[]> {
    return this.reports.getStudentRisk({
      careerId: command.careerId?.trim() || undefined,
    });
  }
}
