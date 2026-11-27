import { Inject, Injectable } from '@nestjs/common';
import type { RiskAssessment } from '@prisma/client';
import type { Page } from '../../../shared';
import {
  RISK_REPOSITORY,
  type RiskAssessmentListFilter,
  type RiskRepository,
} from '../domain/ports/risk.repository';

/** Listado paginado de evaluaciones de riesgo (para el reporte de riesgo). */
@Injectable()
export class ListRiskAssessmentsUseCase {
  constructor(@Inject(RISK_REPOSITORY) private readonly risks: RiskRepository) {}

  execute(filter: RiskAssessmentListFilter): Promise<Page<RiskAssessment>> {
    return this.risks.listRiskAssessments(filter);
  }
}
