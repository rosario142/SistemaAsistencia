import { Module } from '@nestjs/common';
import { AcknowledgeAlertUseCase } from './application/acknowledge-alert.use-case';
import { CreatePolicyUseCase } from './application/create-policy.use-case';
import { ListAlertsUseCase } from './application/list-alerts.use-case';
import { ListPoliciesUseCase } from './application/list-policies.use-case';
import { ListRiskAssessmentsUseCase } from './application/list-risk-assessments.use-case';
import { ResolveAlertUseCase } from './application/resolve-alert.use-case';
import { RunRiskAssessmentUseCase } from './application/run-risk-assessment.use-case';
import { ALERT_REPOSITORY } from './domain/ports/alert.repository';
import { POLICY_REPOSITORY } from './domain/ports/policy.repository';
import { RISK_REPOSITORY } from './domain/ports/risk.repository';
import { PrismaAlertRepository } from './infrastructure/prisma-alert.repository';
import { PrismaPolicyRepository } from './infrastructure/prisma-policy.repository';
import { PrismaRiskRepository } from './infrastructure/prisma-risk.repository';
import { AlertsController } from './presentation/alerts.controller';
import { PoliciesController } from './presentation/policies.controller';
import { RiskAssessmentsController } from './presentation/risk-assessments.controller';

/**
 * Módulo de seguimiento: políticas de asistencia, evaluaciones de riesgo y
 * alertas. `PrismaModule` y `SharedModule` (CLOCK) son globales.
 */
@Module({
  controllers: [PoliciesController, RiskAssessmentsController, AlertsController],
  providers: [
    { provide: POLICY_REPOSITORY, useClass: PrismaPolicyRepository },
    { provide: RISK_REPOSITORY, useClass: PrismaRiskRepository },
    { provide: ALERT_REPOSITORY, useClass: PrismaAlertRepository },
    CreatePolicyUseCase,
    ListPoliciesUseCase,
    RunRiskAssessmentUseCase,
    ListRiskAssessmentsUseCase,
    ListAlertsUseCase,
    AcknowledgeAlertUseCase,
    ResolveAlertUseCase,
  ],
})
export class FollowupModule {}
