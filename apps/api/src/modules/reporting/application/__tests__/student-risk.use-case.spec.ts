import type {
  ReportRepository,
  StudentRiskRow,
} from '../../domain/ports/report.repository';
import { StudentRiskUseCase } from '../student-risk.use-case';

describe('StudentRiskUseCase', () => {
  const reports = {
    getStudentRisk: jest.fn(),
  };

  let useCase: StudentRiskUseCase;

  const rows = [
    {
      student: { id: 'student-1', code: 'S-001' },
      absenceRate: 40,
      riskScore: 40,
      level: 'MEDIUM',
    },
  ] as unknown as StudentRiskRow[];

  beforeEach(() => {
    jest.clearAllMocks();
    reports.getStudentRisk.mockResolvedValue(rows);
    useCase = new StudentRiskUseCase(reports as unknown as ReportRepository);
  });

  it('delega el filtro por carrera al repositorio recortando el valor', async () => {
    const result = await useCase.execute({ careerId: ' career-1 ' });

    expect(reports.getStudentRisk).toHaveBeenCalledWith({ careerId: 'career-1' });
    expect(result).toBe(rows);
  });

  it('omite el filtro por carrera si no se indica o está vacío', async () => {
    await useCase.execute();
    await useCase.execute({ careerId: '   ' });

    expect(reports.getStudentRisk).toHaveBeenNthCalledWith(1, { careerId: undefined });
    expect(reports.getStudentRisk).toHaveBeenNthCalledWith(2, { careerId: undefined });
  });
});
