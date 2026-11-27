import type { Student } from '@prisma/client';
import { Page } from '../../../../shared';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  JustificationListFilter,
  JustificationRepository,
  JustificationWithAttachments,
} from '../../domain/ports/justification.repository';
import { ListJustificationsUseCase } from '../list-justifications.use-case';

describe('ListJustificationsUseCase', () => {
  const repository = { listJustifications: jest.fn(), findStudentByEmail: jest.fn() };

  let useCase: ListJustificationsUseCase;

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
  const coordinatorUser: AuthUser = {
    ...studentUser,
    id: 'coordinator-1',
    email: 'coordinador@sicae.edu',
    roles: ['COORDINADOR_ACADEMICO'],
  };

  const filter: JustificationListFilter = {
    status: 'PENDING',
    studentId: 'student-otro',
    page: 2,
    pageSize: 5,
  };

  const item = { id: 'justification-1' } as unknown as JustificationWithAttachments;
  const page = Page.from([item], 1, 2, 5);

  beforeEach(() => {
    jest.clearAllMocks();
    repository.listJustifications.mockResolvedValue(page);
    repository.findStudentByEmail.mockResolvedValue({ id: 'student-1' } as unknown as Student);
    useCase = new ListJustificationsUseCase(repository as unknown as JustificationRepository);
  });

  it('deja pasar los filtros y la paginación sin restricción para ADMIN', async () => {
    const result = await useCase.execute(filter, adminUser);

    expect(result).toBe(page);
    expect(repository.listJustifications).toHaveBeenCalledWith(filter);
    expect(repository.findStudentByEmail).not.toHaveBeenCalled();
  });

  it('también da acceso completo a COORDINADOR_ACADEMICO', async () => {
    await useCase.execute(filter, coordinatorUser);

    expect(repository.listJustifications).toHaveBeenCalledWith(filter);
    expect(repository.findStudentByEmail).not.toHaveBeenCalled();
  });

  it('fuerza el studentId del estudiante autenticado e ignora el de la consulta', async () => {
    const result = await useCase.execute(filter, studentUser);

    expect(repository.findStudentByEmail).toHaveBeenCalledWith('estudiante@sicae.edu');
    expect(repository.listJustifications).toHaveBeenCalledWith({
      ...filter,
      studentId: 'student-1',
    });
    expect(result).toBe(page);
  });

  it('devuelve una página vacía si el estudiante autenticado no existe', async () => {
    repository.findStudentByEmail.mockResolvedValue(null);

    const result = await useCase.execute(filter, studentUser);

    expect(result).toBeInstanceOf(Page);
    expect(result).toEqual(Page.from([], 0, 2, 5));
    expect(repository.listJustifications).not.toHaveBeenCalled();
  });
});
