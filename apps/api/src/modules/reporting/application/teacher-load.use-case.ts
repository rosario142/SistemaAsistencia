import { Inject, Injectable } from '@nestjs/common';
import { REPORT_REPOSITORY, type ReportRepository, type TeacherLoadRow } from '../domain/ports/report.repository';

export interface TeacherLoadCommand {
  termId: string;
}

/** Devuelve la carga docente (secciones y matrículas activas) de un periodo. */
@Injectable()
export class TeacherLoadUseCase {
  constructor(@Inject(REPORT_REPOSITORY) private readonly reports: ReportRepository) {}

  execute(command: TeacherLoadCommand): Promise<TeacherLoadRow[]> {
    return this.reports.getTeacherLoad({ termId: command.termId });
  }
}
