import type { Alert, AlertSeverity, AttendancePolicy } from '@prisma/client';
import type { Clock } from '../../../../shared';
import type { AlertRepository, CreateAlertData } from '../../domain/ports/alert.repository';
import type { PolicyRepository } from '../../domain/ports/policy.repository';
import type {
  RiskAssessmentData,
  RiskEvaluationWriteResult,
  RiskRepository,
  StudentAttendanceSnapshot,
} from '../../domain/ports/risk.repository';
import { levelForRate, RunRiskAssessmentUseCase } from '../run-risk-assessment.use-case';

describe('RunRiskAssessmentUseCase', () => {
  const now = new Date('2026-03-09T14:00:00.000Z');
  const clock: Clock = {
    now: () => now,
    today: () => new Date('2026-03-09T00:00:00.000Z'),
  };

  const risks = {
    listCandidateStudentIds: jest.fn(),
    findAttendanceSnapshot: jest.fn(),
    saveEvaluation: jest.fn(),
  };

  const policies = {
    listApplicablePolicies: jest.fn(),
  };

  const alerts = {
    findActiveForStudentPolicy: jest.fn(),
  };

  let useCase: RunRiskAssessmentUseCase;

  const snapshot: StudentAttendanceSnapshot = {
    studentId: 'student-1',
    careerId: 'career-1',
    totalSessions: 4,
    absences: 3,
    justifiedAbsences: 1,
    sections: [
      { sectionId: 'section-1', totalSessions: 2, absences: 1, justifiedAbsences: 0 },
      { sectionId: 'section-2', totalSessions: 2, absences: 2, justifiedAbsences: 1 },
    ],
  };

  const violatingPolicy = {
    id: 'policy-1',
    name: 'Política global',
    maxAbsences: 2,
    absencePercentageThreshold: 25,
    toleranceMinutes: 15,
    active: true,
  } as unknown as AttendancePolicy;

  const existingAlert = { id: 'alert-existing', status: 'ACKNOWLEDGED' } as unknown as Alert;

  const writeResult = (alertsCreated: number): RiskEvaluationWriteResult =>
    ({ assessment: {}, alerts: [], alertsCreated }) as unknown as RiskEvaluationWriteResult;

  const savedData = (): RiskAssessmentData => risks.saveEvaluation.mock.calls[0][0] as RiskAssessmentData;
  const savedAlerts = (): CreateAlertData[] => risks.saveEvaluation.mock.calls[0][1] as CreateAlertData[];

  beforeEach(() => {
    jest.clearAllMocks();
    risks.listCandidateStudentIds.mockResolvedValue(['student-1']);
    risks.findAttendanceSnapshot.mockResolvedValue(snapshot);
    risks.saveEvaluation.mockResolvedValue(writeResult(0));
    policies.listApplicablePolicies.mockResolvedValue([]);
    alerts.findActiveForStudentPolicy.mockResolvedValue(null);
    useCase = new RunRiskAssessmentUseCase(
      risks as unknown as RiskRepository,
      policies as unknown as PolicyRepository,
      alerts as unknown as AlertRepository,
      clock,
    );
  });

  it('calcula riskScore y nivel CRITICAL a partir del snapshot de asistencia', async () => {
    const result = await useCase.execute();

    expect(risks.listCandidateStudentIds).toHaveBeenCalledWith(undefined);
    expect(risks.findAttendanceSnapshot).toHaveBeenCalledWith('student-1');
    expect(risks.saveEvaluation).toHaveBeenCalledWith(
      expect.objectContaining({
        studentId: 'student-1',
        evaluatedAt: now,
        totalSessions: 4,
        absences: 3,
        justifiedAbsences: 1,
        absencesRate: 75,
        riskScore: 75,
        level: 'CRITICAL',
        factors: expect.objectContaining({ toleranceMinutes: null }),
      }),
      [],
    );
    expect(result).toEqual({ evaluated: 1, alertsCreated: 0 });
  });

  it('clasifica los límites de nivel LOW, MEDIUM, HIGH y CRITICAL', () => {
    const cases: Array<[number, AlertSeverity]> = [
      [0, 'LOW'],
      [24.9, 'LOW'],
      [25, 'MEDIUM'],
      [49.9, 'MEDIUM'],
      [50, 'HIGH'],
      [74.9, 'HIGH'],
      [75, 'CRITICAL'],
      [100, 'CRITICAL'],
    ];

    for (const [rate, level] of cases) {
      expect(levelForRate(rate)).toBe(level);
    }
  });

  it('redondea el riskScore antes de persistir la evaluación', async () => {
    risks.findAttendanceSnapshot.mockResolvedValue({
      ...snapshot,
      totalSessions: 8,
      absences: 1,
      sections: [],
    });

    await useCase.execute();

    expect(savedData().absencesRate).toBe(12.5);
    expect(savedData().riskScore).toBe(13);
    expect(savedData().level).toBe('LOW');
  });

  it('crea una alerta cuando se supera la política, imputando la sección con más ausencias', async () => {
    policies.listApplicablePolicies.mockResolvedValue([violatingPolicy]);
    risks.saveEvaluation.mockResolvedValue(writeResult(1));

    const result = await useCase.execute();

    expect(policies.listApplicablePolicies).toHaveBeenCalledWith('career-1');
    expect(alerts.findActiveForStudentPolicy).toHaveBeenCalledWith('student-1', 'policy-1');
    expect(savedAlerts()).toEqual([
      expect.objectContaining({
        type: 'POLICY_VIOLATION',
        severity: 'CRITICAL',
        studentId: 'student-1',
        sectionId: 'section-2',
        policyId: 'policy-1',
        status: 'OPEN',
        createdAt: now,
      }),
    ]);
    expect(savedAlerts()[0].message).toContain("Política 'Política global' superada");
    expect(savedAlerts()[0].message).toContain('tasa de ausencias 75.0% ≥ 25%');
    expect(savedAlerts()[0].message).toContain('3 ausencias > 2 permitidas');
    expect(savedData().factors).toEqual(expect.objectContaining({ toleranceMinutes: 15 }));
    expect(result).toEqual({ evaluated: 1, alertsCreated: 1 });
  });

  it('no crea alertas cuando no se supera ningún umbral de la política', async () => {
    policies.listApplicablePolicies.mockResolvedValue([
      {
        ...violatingPolicy,
        maxAbsences: 10,
        absencePercentageThreshold: 80,
      } as unknown as AttendancePolicy,
    ]);

    const result = await useCase.execute();

    expect(alerts.findActiveForStudentPolicy).not.toHaveBeenCalled();
    expect(savedAlerts()).toEqual([]);
    expect(result).toEqual({ evaluated: 1, alertsCreated: 0 });
  });

  it('crea una alerta cuando se superan las ausencias permitidas aunque la tasa sea baja', async () => {
    policies.listApplicablePolicies.mockResolvedValue([
      {
        ...violatingPolicy,
        maxAbsences: 2,
        absencePercentageThreshold: 90,
      } as unknown as AttendancePolicy,
    ]);
    // 3/20 = 15% → LOW, pero supera el máximo de 2 ausencias de la política.
    risks.findAttendanceSnapshot.mockResolvedValue({ ...snapshot, totalSessions: 20, absences: 3 });
    risks.saveEvaluation.mockResolvedValue(writeResult(1));

    await useCase.execute();

    expect(savedData().level).toBe('LOW');
    expect(savedAlerts()).toHaveLength(1);
    expect(savedAlerts()[0].message).toContain('3 ausencias > 2 permitidas');
    expect(savedAlerts()[0].message).not.toContain('tasa de ausencias');
  });

  it('evita duplicados vigentes de alerta por estudiante y política', async () => {
    policies.listApplicablePolicies.mockResolvedValue([violatingPolicy]);
    alerts.findActiveForStudentPolicy.mockResolvedValue(existingAlert);

    const result = await useCase.execute();

    expect(savedAlerts()).toEqual([]);
    expect(result).toEqual({ evaluated: 1, alertsCreated: 0 });
  });

  it('respeta los studentIds explícitos indicados en la entrada', async () => {
    risks.listCandidateStudentIds.mockResolvedValue(['student-2']);
    risks.findAttendanceSnapshot.mockResolvedValue({ ...snapshot, studentId: 'student-2' });

    await useCase.execute({ studentIds: ['student-2', 'student-2'] });

    expect(risks.listCandidateStudentIds).toHaveBeenCalledWith(['student-2', 'student-2']);
    expect(risks.findAttendanceSnapshot).toHaveBeenCalledTimes(1);
    expect(risks.findAttendanceSnapshot).toHaveBeenCalledWith('student-2');
    expect(savedData().studentId).toBe('student-2');
  });

  it('omite a los estudiantes sin snapshot de asistencia', async () => {
    risks.findAttendanceSnapshot.mockResolvedValue(null);

    const result = await useCase.execute();

    expect(risks.saveEvaluation).not.toHaveBeenCalled();
    expect(result).toEqual({ evaluated: 0, alertsCreated: 0 });
  });
});
