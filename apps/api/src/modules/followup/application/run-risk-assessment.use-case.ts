import { Inject, Injectable } from '@nestjs/common';
import type { AlertSeverity } from '@prisma/client';
import { CLOCK, type Clock } from '../../../shared';
import {
  ALERT_REPOSITORY,
  type AlertRepository,
  type CreateAlertData,
} from '../domain/ports/alert.repository';
import {
  POLICY_REPOSITORY,
  type PolicyRepository,
} from '../domain/ports/policy.repository';
import {
  RISK_REPOSITORY,
  type RiskRepository,
} from '../domain/ports/risk.repository';

/** Entrada opcional: si se omiten los IDs se evalúan todos los matriculados ACTIVE. */
export interface RunRiskAssessmentInput {
  studentIds?: string[];
}

/** Resultado agregado de la ejecución. */
export interface RunRiskAssessmentResult {
  evaluated: number;
  alertsCreated: number;
}

/** Clasificación del riesgo según el porcentaje de ausencias. */
export function levelForRate(absencesRate: number): AlertSeverity {
  if (absencesRate >= 75) return 'CRITICAL';
  if (absencesRate >= 50) return 'HIGH';
  if (absencesRate >= 25) return 'MEDIUM';
  return 'LOW';
}

/**
 * RF-FU-02/03/05: evalúa el riesgo por estudiante a partir de sus sesiones
 * CLOSED, persiste un `RiskAssessment` y dispara alertas por política activa
 * (global + carrera), evitando duplicados vigentes. Cada estudiante se procesa
 * en una transacción atómica en el repositorio de riesgo.
 */
@Injectable()
export class RunRiskAssessmentUseCase {
  constructor(
    @Inject(RISK_REPOSITORY) private readonly risks: RiskRepository,
    @Inject(POLICY_REPOSITORY) private readonly policies: PolicyRepository,
    @Inject(ALERT_REPOSITORY) private readonly alerts: AlertRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: RunRiskAssessmentInput = {}): Promise<RunRiskAssessmentResult> {
    const now = this.clock.now();
    const studentIds = await this.risks.listCandidateStudentIds(input.studentIds);
    let evaluated = 0;
    let alertsCreated = 0;

    for (const studentId of studentIds) {
      const snapshot = await this.risks.findAttendanceSnapshot(studentId);
      if (!snapshot) continue;

      const absencesRate = snapshot.totalSessions
        ? (snapshot.absences / snapshot.totalSessions) * 100
        : 0;
      const riskScore = Math.round(absencesRate);
      const level = levelForRate(absencesRate);
      const applicablePolicies = await this.policies.listApplicablePolicies(snapshot.careerId);

      // Sección con más ausencias (sólo si hay ausencias que imputar).
      const worstSection = [...snapshot.sections]
        .filter((section) => section.absences > 0)
        .sort(
          (a, b) => b.absences - a.absences || b.totalSessions - a.totalSessions,
        )[0];

      const pendingAlerts: CreateAlertData[] = [];
      for (const policy of applicablePolicies) {
        const exceedsRate = absencesRate >= policy.absencePercentageThreshold;
        const exceedsAbsences = snapshot.absences > policy.maxAbsences;
        if (!exceedsRate && !exceedsAbsences) continue;

        const duplicate = await this.alerts.findActiveForStudentPolicy(studentId, policy.id);
        if (duplicate) continue;

        const reasons: string[] = [];
        if (exceedsRate) {
          reasons.push(
            `tasa de ausencias ${absencesRate.toFixed(1)}% ≥ ${policy.absencePercentageThreshold}%`,
          );
        }
        if (exceedsAbsences) {
          reasons.push(
            `${snapshot.absences} ausencias > ${policy.maxAbsences} permitidas`,
          );
        }

        pendingAlerts.push({
          type: 'POLICY_VIOLATION',
          severity: level,
          message: `Política '${policy.name}' superada: ${reasons.join('; ')} en ${snapshot.totalSessions} sesiones cerradas.`,
          studentId,
          sectionId: worstSection?.sectionId,
          policyId: policy.id,
          status: 'OPEN',
          createdAt: now,
        });
      }

      // La tolerancia reportada es la de la política que disparó la primera
      // alerta, no la de cualquier política aplicable.
      const firstAlertPolicy = applicablePolicies.find(
        (policy) => policy.id === pendingAlerts[0]?.policyId,
      );

      const result = await this.risks.saveEvaluation(
        {
          studentId,
          evaluatedAt: now,
          totalSessions: snapshot.totalSessions,
          absences: snapshot.absences,
          justifiedAbsences: snapshot.justifiedAbsences,
          absencesRate,
          riskScore,
          level,
          factors: {
            totalSessions: snapshot.totalSessions,
            absences: snapshot.absences,
            justifiedAbsences: snapshot.justifiedAbsences,
            absencesRate,
            riskScore,
            level,
            toleranceMinutes: firstAlertPolicy?.toleranceMinutes ?? null,
          },
        },
        pendingAlerts,
      );

      evaluated += 1;
      alertsCreated += result.alertsCreated;
    }

    return { evaluated, alertsCreated };
  }
}
