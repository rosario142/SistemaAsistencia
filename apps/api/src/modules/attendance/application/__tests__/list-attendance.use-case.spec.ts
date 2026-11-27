import { Page } from '../../../../shared';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  AttendanceListFilter,
  AttendanceRepository,
} from '../../domain/ports/attendance.repository';
import { ListAttendanceUseCase } from '../list-attendance.use-case';

describe('ListAttendanceUseCase', () => {
  const attendance = {
    list: jest.fn(),
    findStudentIdByEmail: jest.fn(),
  };

  let useCase: ListAttendanceUseCase;

  const filter: AttendanceListFilter = {
    sessionId: 'session-1',
    studentId: 'student-otro',
    status: 'PRESENT',
    page: 2,
    pageSize: 10,
  };

  const docente: AuthUser = {
    id: 'teacher-1',
    email: 'docente@sicae.edu',
    firstName: 'María',
    lastName: 'Gómez',
    roles: ['DOCENTE'],
  };

  const estudiante: AuthUser = {
    id: 'user-2',
    email: 'estudiante@sicae.edu',
    firstName: 'Ana',
    lastName: 'Pérez',
    roles: ['ESTUDIANTE'],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListAttendanceUseCase(attendance as unknown as AttendanceRepository);
  });

  it('delega el filtro completo sin restricciones para un docente', async () => {
    const page = { items: [{ id: 'record-1' }], total: 1, page: 2, pageSize: 10 };
    attendance.list.mockResolvedValue(page);

    const result = await useCase.execute(filter, docente);

    expect(attendance.findStudentIdByEmail).not.toHaveBeenCalled();
    expect(attendance.list).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('fuerza el studentId del estudiante autenticado e ignora el recibido en el filtro', async () => {
    const page = { items: [{ id: 'record-2' }], total: 1, page: 2, pageSize: 10 };
    attendance.findStudentIdByEmail.mockResolvedValue('student-1');
    attendance.list.mockResolvedValue(page);

    const result = await useCase.execute(filter, estudiante);

    expect(attendance.findStudentIdByEmail).toHaveBeenCalledWith('estudiante@sicae.edu');
    expect(attendance.list).toHaveBeenCalledWith({ ...filter, studentId: 'student-1' });
    expect(result).toBe(page);
  });

  it('devuelve una página vacía si el email del estudiante no tiene registro', async () => {
    attendance.findStudentIdByEmail.mockResolvedValue(null);

    const result = await useCase.execute(filter, estudiante);

    expect(attendance.list).not.toHaveBeenCalled();
    expect(result).toBeInstanceOf(Page);
    expect(result).toEqual(Page.from([], 0, 2, 10));
  });

  it('no restringe a usuarios con el rol ESTUDIANTE junto a otro rol', async () => {
    attendance.list.mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 10 });

    await useCase.execute(filter, { ...estudiante, roles: ['ESTUDIANTE', 'DOCENTE'] });

    expect(attendance.findStudentIdByEmail).not.toHaveBeenCalled();
    expect(attendance.list).toHaveBeenCalledWith(filter);
  });

  it('restringe a sus registros a un estudiante con otro rol no privilegiado', async () => {
    attendance.findStudentIdByEmail.mockResolvedValue('student-1');
    attendance.list.mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 10 });

    const mixto = { ...estudiante, roles: ['ESTUDIANTE', 'OTRO'] } as unknown as AuthUser;
    await useCase.execute(filter, mixto);

    expect(attendance.findStudentIdByEmail).toHaveBeenCalledWith('estudiante@sicae.edu');
    expect(attendance.list).toHaveBeenCalledWith({ ...filter, studentId: 'student-1' });
  });

  it('no restringe a usuarios sin roles', async () => {
    attendance.list.mockResolvedValue({ items: [], total: 0, page: 2, pageSize: 10 });

    await useCase.execute(filter, { ...estudiante, roles: [] });

    expect(attendance.findStudentIdByEmail).not.toHaveBeenCalled();
    expect(attendance.list).toHaveBeenCalledWith(filter);
  });
});
