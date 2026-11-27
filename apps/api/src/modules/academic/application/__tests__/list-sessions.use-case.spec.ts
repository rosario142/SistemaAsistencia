import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type { SessionListFilter, SessionRepository } from '../../domain/ports/session.repository';
import { ListSessionsUseCase } from '../list-sessions.use-case';

describe('ListSessionsUseCase', () => {
  const sessions = {
    listSessions: jest.fn(),
  };

  let useCase: ListSessionsUseCase;

  const teacher: AuthUser = {
    id: 'teacher-1',
    email: 'docente@sicae.edu',
    firstName: 'María',
    lastName: 'Gómez',
    roles: ['DOCENTE'],
  };

  const filter: SessionListFilter = {
    sectionId: 'section-1',
    status: 'SCHEDULED',
    teacherId: 'teacher-otro',
    page: 1,
    pageSize: 20,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListSessionsUseCase(sessions as unknown as SessionRepository);
  });

  it('fuerza el docente autenticado cuando el usuario sólo tiene el rol DOCENTE', async () => {
    const page = { items: [{ id: 'session-1' }], total: 1, page: 1, pageSize: 20 };
    sessions.listSessions.mockResolvedValue(page);

    const result = await useCase.execute(filter, teacher);

    expect(sessions.listSessions).toHaveBeenCalledWith({ ...filter, teacherId: 'teacher-1' });
    expect(result).toBe(page);
  });

  it('respeta el filtro recibido para un usuario administrador', async () => {
    sessions.listSessions.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });

    await useCase.execute(filter, { ...teacher, roles: ['ADMIN'] });

    expect(sessions.listSessions).toHaveBeenCalledWith(filter);
  });

  it('respeta el filtro recibido cuando el docente también tiene otro rol', async () => {
    sessions.listSessions.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });

    await useCase.execute(filter, { ...teacher, roles: ['DOCENTE', 'COORDINADOR_ACADEMICO'] });

    expect(sessions.listSessions).toHaveBeenCalledWith(filter);
  });

  it('restringe a sus secciones a un DOCENTE con roles no administrativos adicionales', async () => {
    sessions.listSessions.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });

    await useCase.execute(filter, { ...teacher, roles: ['DOCENTE', 'ESTUDIANTE'] });

    expect(sessions.listSessions).toHaveBeenCalledWith({ ...filter, teacherId: 'teacher-1' });
  });

  it('respeta el filtro recibido cuando el usuario no tiene roles', async () => {
    sessions.listSessions.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });

    await useCase.execute(filter, { ...teacher, roles: [] });

    expect(sessions.listSessions).toHaveBeenCalledWith(filter);
  });
});
