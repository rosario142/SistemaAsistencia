import { NotFoundError } from '../../../../shared';
import type { SectionRepository } from '../../domain/ports/section.repository';
import { ListSectionSchedulesUseCase } from '../list-section-schedules.use-case';

describe('ListSectionSchedulesUseCase', () => {
  const sections = {
    sectionExists: jest.fn(),
    listSchedules: jest.fn(),
  };

  let useCase: ListSectionSchedulesUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListSectionSchedulesUseCase(sections as unknown as SectionRepository);
  });

  it('devuelve los horarios de una sección existente', async () => {
    const schedules = [
      { id: 'schedule-1', dayOfWeek: 0 },
      { id: 'schedule-2', dayOfWeek: 2 },
    ];
    sections.sectionExists.mockResolvedValue(true);
    sections.listSchedules.mockResolvedValue(schedules);

    const result = await useCase.execute('section-1');

    expect(sections.listSchedules).toHaveBeenCalledWith('section-1');
    expect(result).toBe(schedules);
  });

  it('lanza NotFoundError si la sección no existe', async () => {
    sections.sectionExists.mockResolvedValue(false);

    await expect(useCase.execute('missing-section')).rejects.toBeInstanceOf(NotFoundError);
    expect(sections.listSchedules).not.toHaveBeenCalled();
  });
});
