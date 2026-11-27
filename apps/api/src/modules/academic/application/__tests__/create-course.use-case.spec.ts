import { ConflictError, NotFoundError } from '../../../../shared';
import type { CareerRepository, CreateCourseData } from '../../domain/ports/career.repository';
import { CreateCourseUseCase } from '../create-course.use-case';

describe('CreateCourseUseCase', () => {
  const careers = {
    careerExists: jest.fn(),
    findCourseByCode: jest.fn(),
    createCourse: jest.fn(),
  };

  let useCase: CreateCourseUseCase;

  const dto: CreateCourseData = {
    careerId: 'career-1',
    code: '  IS-101  ',
    name: '  Ingeniería de Requisitos  ',
    credits: 4,
    semester: 1,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CreateCourseUseCase(careers as unknown as CareerRepository);
  });

  it('crea el curso normalizando código y nombre', async () => {
    const created = { id: 'course-1', code: 'IS-101' };
    careers.careerExists.mockResolvedValue(true);
    careers.findCourseByCode.mockResolvedValue(null);
    careers.createCourse.mockResolvedValue(created);

    const result = await useCase.execute(dto);

    expect(careers.findCourseByCode).toHaveBeenCalledWith('career-1', 'IS-101');
    expect(careers.createCourse).toHaveBeenCalledWith({
      careerId: 'career-1',
      code: 'IS-101',
      name: 'Ingeniería de Requisitos',
      credits: 4,
      semester: 1,
    });
    expect(result).toBe(created);
  });

  it('lanza NotFoundError si la carrera no existe', async () => {
    careers.careerExists.mockResolvedValue(false);

    await expect(useCase.execute(dto)).rejects.toBeInstanceOf(NotFoundError);
    expect(careers.findCourseByCode).not.toHaveBeenCalled();
    expect(careers.createCourse).not.toHaveBeenCalled();
  });

  it('lanza ConflictError si el código ya está usado en la carrera', async () => {
    careers.careerExists.mockResolvedValue(true);
    careers.findCourseByCode.mockResolvedValue({ id: 'course-1' });

    const error = await useCase.execute(dto).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain('IS-101');
    expect(careers.createCourse).not.toHaveBeenCalled();
  });
});
