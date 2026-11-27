import type {
  EnrollmentListFilter,
  EnrollmentRepository,
} from '../../domain/ports/enrollment.repository';
import { ListEnrollmentsUseCase } from '../list-enrollments.use-case';

describe('ListEnrollmentsUseCase', () => {
  const enrollments = {
    listEnrollments: jest.fn(),
    studentExists: jest.fn(),
    findSection: jest.fn(),
    findEnrollment: jest.fn(),
    countActiveBySection: jest.fn(),
    createEnrollment: jest.fn(),
  };

  let useCase: ListEnrollmentsUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListEnrollmentsUseCase(enrollments as unknown as EnrollmentRepository);
  });

  it('delega el filtro completo y devuelve la página del repositorio', async () => {
    const filter: EnrollmentListFilter = {
      sectionId: 'section-1',
      studentId: 'student-1',
      status: 'ACTIVE',
      page: 2,
      pageSize: 5,
    };
    const page = { items: [], total: 0, page: 2, pageSize: 5 };
    enrollments.listEnrollments.mockResolvedValue(page);

    const result = await useCase.execute(filter);

    expect(enrollments.listEnrollments).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega la paginación cuando no hay filtros opcionales', async () => {
    const filter: EnrollmentListFilter = { page: 1, pageSize: 20 };
    enrollments.listEnrollments.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });

    await useCase.execute(filter);

    expect(enrollments.listEnrollments).toHaveBeenCalledTimes(1);
    expect(enrollments.listEnrollments).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
  });

  it('conserva el estado INACTIVE en el filtro delegado', async () => {
    const filter: EnrollmentListFilter = { status: 'INACTIVE', page: 4, pageSize: 10 };
    enrollments.listEnrollments.mockResolvedValue({ items: [], total: 0, page: 4, pageSize: 10 });

    await useCase.execute(filter);

    expect(enrollments.listEnrollments).toHaveBeenCalledWith({
      status: 'INACTIVE',
      page: 4,
      pageSize: 10,
    });
  });
});
