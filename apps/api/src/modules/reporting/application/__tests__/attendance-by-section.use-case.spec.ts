import { NotFoundError, ValidationError } from '../../../../shared';
import type {
  AttendanceBySectionReport,
  ReportRepository,
} from '../../domain/ports/report.repository';
import { AttendanceBySectionUseCase } from '../attendance-by-section.use-case';

describe('AttendanceBySectionUseCase', () => {
  const reports = {
    getAttendanceBySection: jest.fn(),
  };

  let useCase: AttendanceBySectionUseCase;

  const report = {
    section: { id: 'section-1', name: 'Sección 1', course: { name: 'Requisitos' } },
    rows: [{ date: new Date('2026-03-09T00:00:00.000Z'), present: 8, absent: 2, justified: 1 }],
  } as unknown as AttendanceBySectionReport;

  beforeEach(() => {
    jest.clearAllMocks();
    reports.getAttendanceBySection.mockResolvedValue(report);
    useCase = new AttendanceBySectionUseCase(reports as unknown as ReportRepository);
  });

  it('delega en el repositorio con la sección y el rango de fechas normalizado', async () => {
    const result = await useCase.execute({
      sectionId: 'section-1',
      from: '2026-03-01T00:00:00.000Z',
      to: '2026-03-31T00:00:00.000Z',
    });

    expect(reports.getAttendanceBySection).toHaveBeenCalledWith({
      sectionId: 'section-1',
      from: new Date('2026-03-01T00:00:00.000Z'),
      to: new Date('2026-03-31T00:00:00.000Z'),
    });
    expect(result).toBe(report);
  });

  it('acepta fechas ya convertidas a Date sin alterarlas', async () => {
    const from = new Date('2026-03-01T00:00:00.000Z');
    const to = new Date('2026-03-31T00:00:00.000Z');

    await useCase.execute({ sectionId: 'section-1', from, to });

    expect(reports.getAttendanceBySection).toHaveBeenCalledWith({ sectionId: 'section-1', from, to });
  });

  it('lanza NotFoundError si la sección no existe', async () => {
    reports.getAttendanceBySection.mockResolvedValue(null);

    await expect(
      useCase.execute({
        sectionId: 'missing-section',
        from: '2026-03-01T00:00:00.000Z',
        to: '2026-03-31T00:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('lanza ValidationError si from es posterior a to', async () => {
    await expect(
      useCase.execute({
        sectionId: 'section-1',
        from: '2026-03-31T00:00:00.000Z',
        to: '2026-03-01T00:00:00.000Z',
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(reports.getAttendanceBySection).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si alguna fecha no es válida', async () => {
    await expect(
      useCase.execute({ sectionId: 'section-1', from: 'fecha-invalida', to: '2026-03-31' }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(reports.getAttendanceBySection).not.toHaveBeenCalled();
  });
});
