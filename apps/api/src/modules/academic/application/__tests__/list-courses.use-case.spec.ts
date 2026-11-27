import type { CareerRepository, CourseListFilter } from '../../domain/ports/career.repository';
import { ListCoursesUseCase } from '../list-courses.use-case';

describe('ListCoursesUseCase', () => {
  const careers = {
    listCourses: jest.fn(),
  };

  let useCase: ListCoursesUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListCoursesUseCase(careers as unknown as CareerRepository);
  });

  it('delega el filtro por carrera, semestre y paginación sin alterarlo', async () => {
    const filter: CourseListFilter = {
      careerId: 'career-1',
      semester: 2,
      page: 1,
      pageSize: 15,
    };
    const page = { items: [{ id: 'course-1' }], total: 1, page: 1, pageSize: 15 };
    careers.listCourses.mockResolvedValue(page);

    const result = await useCase.execute(filter);

    expect(careers.listCourses).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega el listado sin filtros opcionales', async () => {
    const filter: CourseListFilter = { page: 2, pageSize: 10 };
    careers.listCourses.mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 10 });

    await useCase.execute(filter);

    expect(careers.listCourses).toHaveBeenCalledWith({ page: 2, pageSize: 10 });
  });
});
