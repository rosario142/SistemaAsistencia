import { ConflictError, NotFoundError, ValidationError } from '../../../../shared';
import type { CreateSectionData, SectionRepository } from '../../domain/ports/section.repository';
import { CreateSectionUseCase } from '../create-section.use-case';

describe('CreateSectionUseCase', () => {
  const sections = {
    courseExists: jest.fn(),
    termExists: jest.fn(),
    teacherExists: jest.fn(),
    findSection: jest.fn(),
    createSection: jest.fn(),
  };

  let useCase: CreateSectionUseCase;

  const dto: CreateSectionData = {
    courseId: 'course-1',
    termId: 'term-1',
    name: '  Sección A  ',
    capacity: 30,
    teacherId: 'teacher-1',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CreateSectionUseCase(sections as unknown as SectionRepository);
  });

  it('crea la sección recortando el nombre cuando todas las validaciones pasan', async () => {
    const created = { id: 'section-1', name: 'Sección A' };
    sections.courseExists.mockResolvedValue(true);
    sections.termExists.mockResolvedValue(true);
    sections.teacherExists.mockResolvedValue(true);
    sections.findSection.mockResolvedValue(null);
    sections.createSection.mockResolvedValue(created);

    const result = await useCase.execute(dto);

    expect(sections.teacherExists).toHaveBeenCalledWith('teacher-1');
    expect(sections.findSection).toHaveBeenCalledWith('course-1', 'term-1', 'Sección A');
    expect(sections.createSection).toHaveBeenCalledWith({ ...dto, name: 'Sección A' });
    expect(result).toBe(created);
  });

  it('lanza NotFoundError si el curso no existe', async () => {
    sections.courseExists.mockResolvedValue(false);

    await expect(useCase.execute(dto)).rejects.toBeInstanceOf(NotFoundError);
    expect(sections.termExists).not.toHaveBeenCalled();
    expect(sections.createSection).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si el periodo no existe', async () => {
    sections.courseExists.mockResolvedValue(true);
    sections.termExists.mockResolvedValue(false);

    await expect(useCase.execute(dto)).rejects.toBeInstanceOf(NotFoundError);
    expect(sections.teacherExists).not.toHaveBeenCalled();
    expect(sections.createSection).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la capacidad no es positiva', async () => {
    sections.courseExists.mockResolvedValue(true);
    sections.termExists.mockResolvedValue(true);

    await expect(useCase.execute({ ...dto, capacity: 0 })).rejects.toBeInstanceOf(ValidationError);
    expect(sections.teacherExists).not.toHaveBeenCalled();
    expect(sections.createSection).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si el docente indicado no existe', async () => {
    sections.courseExists.mockResolvedValue(true);
    sections.termExists.mockResolvedValue(true);
    sections.teacherExists.mockResolvedValue(false);

    await expect(useCase.execute(dto)).rejects.toBeInstanceOf(NotFoundError);
    expect(sections.findSection).not.toHaveBeenCalled();
    expect(sections.createSection).not.toHaveBeenCalled();
  });

  it('lanza ConflictError si ya existe la sección para el curso y periodo', async () => {
    sections.courseExists.mockResolvedValue(true);
    sections.termExists.mockResolvedValue(true);
    sections.teacherExists.mockResolvedValue(true);
    sections.findSection.mockResolvedValue({ id: 'section-1' });

    const error = await useCase.execute(dto).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain('Sección A');
    expect(sections.createSection).not.toHaveBeenCalled();
  });

  it('no valida docente cuando el campo es opcional y se omite', async () => {
    sections.courseExists.mockResolvedValue(true);
    sections.termExists.mockResolvedValue(true);
    sections.findSection.mockResolvedValue(null);
    sections.createSection.mockResolvedValue({ id: 'section-2' });

    await useCase.execute({ courseId: 'course-1', termId: 'term-1', name: 'Sección B', capacity: 20 });

    expect(sections.teacherExists).not.toHaveBeenCalled();
    expect(sections.createSection).toHaveBeenCalledWith({
      courseId: 'course-1',
      termId: 'term-1',
      name: 'Sección B',
      capacity: 20,
    });
  });
});
