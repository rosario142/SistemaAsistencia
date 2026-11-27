import type { StudentListFilter, StudentRepository } from '../../domain/ports/student.repository';
import { ListStudentsUseCase } from '../list-students.use-case';

describe('ListStudentsUseCase', () => {
  const students = {
    listStudents: jest.fn(),
    careerExists: jest.fn(),
    findStudentByCode: jest.fn(),
    findStudentByEmail: jest.fn(),
    createStudent: jest.fn(),
  };

  let useCase: ListStudentsUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListStudentsUseCase(students as unknown as StudentRepository);
  });

  it('delega el filtro completo y devuelve la página del repositorio', async () => {
    const filter: StudentListFilter = {
      q: 'ana',
      careerId: 'career-1',
      active: true,
      page: 2,
      pageSize: 5,
    };
    const page = { items: [], total: 0, page: 2, pageSize: 5 };
    students.listStudents.mockResolvedValue(page);

    const result = await useCase.execute(filter);

    expect(students.listStudents).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('conserva active: false en el filtro delegado', async () => {
    const filter: StudentListFilter = { active: false, page: 1, pageSize: 10 };
    students.listStudents.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 10 });

    await useCase.execute(filter);

    expect(students.listStudents).toHaveBeenCalledWith({
      active: false,
      page: 1,
      pageSize: 10,
    });
  });

  it('delega la paginación cuando no hay filtros opcionales', async () => {
    const filter: StudentListFilter = { page: 3, pageSize: 20 };
    students.listStudents.mockResolvedValue({ items: [], total: 0, page: 3, pageSize: 20 });

    await useCase.execute(filter);

    expect(students.listStudents).toHaveBeenCalledTimes(1);
    expect(students.listStudents).toHaveBeenCalledWith({ page: 3, pageSize: 20 });
  });
});
