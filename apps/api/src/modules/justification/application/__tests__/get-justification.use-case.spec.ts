import type { Student } from '@prisma/client';
import { ForbiddenError, NotFoundError } from '../../../../shared';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  JustificationRepository,
  JustificationWithAttachments,
} from '../../domain/ports/justification.repository';
import { GetJustificationUseCase } from '../get-justification.use-case';

describe('GetJustificationUseCase', () => {
  const repository = { findJustificationById: jest.fn(), findStudentByEmail: jest.fn() };

  let useCase: GetJustificationUseCase;

  const studentUser: AuthUser = {
    id: 'user-student',
    email: 'estudiante@sicae.edu',
    firstName: 'Elena',
    lastName: 'Pérez',
    roles: ['ESTUDIANTE'],
  };
  const adminUser: AuthUser = {
    ...studentUser,
    id: 'admin-1',
    email: 'admin@sicae.edu',
    roles: ['ADMIN'],
  };

  const justification = {
    id: 'justification-1',
    studentId: 'student-1',
    status: 'PENDING',
    reason: 'Enfermedad',
  } as unknown as JustificationWithAttachments;

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findJustificationById.mockResolvedValue(justification);
    repository.findStudentByEmail.mockResolvedValue({ id: 'student-1' } as unknown as Student);
    useCase = new GetJustificationUseCase(repository as unknown as JustificationRepository);
  });

  it('devuelve la justificación al estudiante dueño', async () => {
    const result = await useCase.execute('justification-1', studentUser);

    expect(repository.findJustificationById).toHaveBeenCalledWith('justification-1');
    expect(repository.findStudentByEmail).toHaveBeenCalledWith('estudiante@sicae.edu');
    expect(result).toBe(justification);
  });

  it('permite a un directivo consultar cualquier justificación sin buscar su email', async () => {
    const result = await useCase.execute('justification-1', adminUser);

    expect(result).toBe(justification);
    expect(repository.findStudentByEmail).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si la justificación no existe', async () => {
    repository.findJustificationById.mockResolvedValue(null);

    const error = await useCase
      .execute('missing', studentUser)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(NotFoundError);
    expect((error as Error).message).toContain('missing');
    expect(repository.findStudentByEmail).not.toHaveBeenCalled();
  });

  it('lanza ForbiddenError si la justificación pertenece a otro estudiante', async () => {
    repository.findStudentByEmail.mockResolvedValue({ id: 'student-otro' } as unknown as Student);

    await expect(useCase.execute('justification-1', studentUser)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it('lanza ForbiddenError si el usuario no tiene perfil de estudiante', async () => {
    repository.findStudentByEmail.mockResolvedValue(null);

    await expect(useCase.execute('justification-1', studentUser)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });
});
