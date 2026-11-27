import type { ReportRepository, TeacherLoadRow } from '../../domain/ports/report.repository';
import { TeacherLoadUseCase } from '../teacher-load.use-case';

describe('TeacherLoadUseCase', () => {
  const reports = {
    getTeacherLoad: jest.fn(),
  };

  let useCase: TeacherLoadUseCase;

  const rows = [
    {
      teacher: { id: 'teacher-1', firstName: 'Ana', lastName: 'Pérez' },
      sections: 3,
      students: 60,
    },
  ] as unknown as TeacherLoadRow[];

  beforeEach(() => {
    jest.clearAllMocks();
    reports.getTeacherLoad.mockResolvedValue(rows);
    useCase = new TeacherLoadUseCase(reports as unknown as ReportRepository);
  });

  it('delega el filtro por periodo al repositorio', async () => {
    const result = await useCase.execute({ termId: 'term-1' });

    expect(reports.getTeacherLoad).toHaveBeenCalledWith({ termId: 'term-1' });
    expect(result).toBe(rows);
  });
});
