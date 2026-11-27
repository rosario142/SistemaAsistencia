import type { RiskAssessment } from '@prisma/client';
import { Page } from '../../../../shared';
import type {
  RiskAssessmentListFilter,
  RiskRepository,
} from '../../domain/ports/risk.repository';
import { ListRiskAssessmentsUseCase } from '../list-risk-assessments.use-case';

describe('ListRiskAssessmentsUseCase', () => {
  const risks = {
    listRiskAssessments: jest.fn(),
  };

  let useCase: ListRiskAssessmentsUseCase;

  const assessment = { id: 'assessment-1', level: 'CRITICAL' } as unknown as RiskAssessment;
  const page = Page.from([assessment], 1, 3, 5);

  beforeEach(() => {
    jest.clearAllMocks();
    risks.listRiskAssessments.mockResolvedValue(page);
    useCase = new ListRiskAssessmentsUseCase(risks as unknown as RiskRepository);
  });

  it('delega el filtro por nivel, estudiante y paginación al repositorio', async () => {
    const filter: RiskAssessmentListFilter = {
      level: 'CRITICAL',
      studentId: 'student-1',
      page: 3,
      pageSize: 5,
    };

    const result = await useCase.execute(filter);

    expect(risks.listRiskAssessments).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega el listado sin filtros opcionales', async () => {
    const filter: RiskAssessmentListFilter = { page: 1, pageSize: 10 };

    await useCase.execute(filter);

    expect(risks.listRiskAssessments).toHaveBeenCalledWith(filter);
  });
});
