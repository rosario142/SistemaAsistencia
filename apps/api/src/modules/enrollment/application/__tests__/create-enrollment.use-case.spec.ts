import type { Enrollment, Section } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../../../shared';
import type {
  CreateEnrollmentData,
  EnrollmentRepository,
} from '../../domain/ports/enrollment.repository';
import { CreateEnrollmentUseCase } from '../create-enrollment.use-case';

describe('CreateEnrollmentUseCase', () => {
  const enrollments = {
    studentExists: jest.fn(),
    findSection: jest.fn(),
    findEnrollment: jest.fn(),
    countActiveBySection: jest.fn(),
    createEnrollment: jest.fn(),
    listEnrollments: jest.fn(),
  };

  let useCase: CreateEnrollmentUseCase;

  const dto: CreateEnrollmentData = { studentId: 'student-1', sectionId: 'section-1' };

  const section = { id: 'section-1', capacity: 30 } as unknown as Section;

  const createdEnrollment = {
    id: 'enrollment-1',
    studentId: 'student-1',
    sectionId: 'section-1',
    status: 'ACTIVE',
  } as unknown as Enrollment;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CreateEnrollmentUseCase(enrollments as unknown as EnrollmentRepository);
  });

  it('crea la matrícula ACTIVE delegando en el repositorio', async () => {
    enrollments.studentExists.mockResolvedValue(true);
    enrollments.findSection.mockResolvedValue(section);
    enrollments.findEnrollment.mockResolvedValue(null);
    enrollments.countActiveBySection.mockResolvedValue(0);
    enrollments.createEnrollment.mockResolvedValue(createdEnrollment);

    const result = await useCase.execute(dto);

    expect(enrollments.studentExists).toHaveBeenCalledWith('student-1');
    expect(enrollments.findSection).toHaveBeenCalledWith('section-1');
    expect(enrollments.findEnrollment).toHaveBeenCalledWith('student-1', 'section-1');
    expect(enrollments.countActiveBySection).toHaveBeenCalledWith('section-1');
    expect(enrollments.createEnrollment).toHaveBeenCalledWith(dto);
    expect(result.status).toBe('ACTIVE');
    expect(result).toBe(createdEnrollment);
  });

  it('lanza NotFoundError si el estudiante no existe', async () => {
    enrollments.studentExists.mockResolvedValue(false);

    await expect(useCase.execute(dto)).rejects.toBeInstanceOf(NotFoundError);
    expect(enrollments.findSection).not.toHaveBeenCalled();
    expect(enrollments.createEnrollment).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si la sección no existe', async () => {
    enrollments.studentExists.mockResolvedValue(true);
    enrollments.findSection.mockResolvedValue(null);

    await expect(useCase.execute(dto)).rejects.toBeInstanceOf(NotFoundError);
    expect(enrollments.findEnrollment).not.toHaveBeenCalled();
    expect(enrollments.createEnrollment).not.toHaveBeenCalled();
  });

  it('lanza ConflictError si el estudiante ya está matriculado en la sección', async () => {
    enrollments.studentExists.mockResolvedValue(true);
    enrollments.findSection.mockResolvedValue(section);
    enrollments.findEnrollment.mockResolvedValue(createdEnrollment);

    const error = await useCase.execute(dto).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain('ya está matriculado');
    expect(enrollments.countActiveBySection).not.toHaveBeenCalled();
    expect(enrollments.createEnrollment).not.toHaveBeenCalled();
  });

  it('lanza ConflictError si la sección alcanzó su capacidad', async () => {
    enrollments.studentExists.mockResolvedValue(true);
    enrollments.findSection.mockResolvedValue({ ...section, capacity: 2 });
    enrollments.findEnrollment.mockResolvedValue(null);
    enrollments.countActiveBySection.mockResolvedValue(2);

    const error = await useCase.execute(dto).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain('capacidad');
    expect(enrollments.createEnrollment).not.toHaveBeenCalled();
  });
});
