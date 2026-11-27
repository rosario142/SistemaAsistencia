import type { SectionListFilter, SectionRepository } from '../../domain/ports/section.repository';
import { ListSectionsUseCase } from '../list-sections.use-case';

describe('ListSectionsUseCase', () => {
  const sections = {
    listSections: jest.fn(),
  };

  let useCase: ListSectionsUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListSectionsUseCase(sections as unknown as SectionRepository);
  });

  it('delega todos los filtros y la paginación al repositorio', async () => {
    const filter: SectionListFilter = {
      courseId: 'course-1',
      termId: 'term-1',
      teacherId: 'teacher-1',
      page: 1,
      pageSize: 25,
    };
    const page = { items: [{ id: 'section-1' }], total: 1, page: 1, pageSize: 25 };
    sections.listSections.mockResolvedValue(page);

    const result = await useCase.execute(filter);

    expect(sections.listSections).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega el listado sin filtros opcionales', async () => {
    const filter: SectionListFilter = { page: 2, pageSize: 10 };
    sections.listSections.mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 10 });

    await useCase.execute(filter);

    expect(sections.listSections).toHaveBeenCalledWith({ page: 2, pageSize: 10 });
  });
});
