import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  AttendanceRepository,
  AttendanceSummary,
} from '../../domain/ports/attendance.repository';
import {
  AttendanceSummaryUseCase,
  type AttendanceSummaryQuery,
} from '../attendance-summary.use-case';

describe('AttendanceSummaryUseCase', () => {
  const attendance = {
    summary: jest.fn(),
    findStudentIdByEmail: jest.fn(),
  };

  let useCase: AttendanceSummaryUseCase;

  const admin: AuthUser = {
    id: 'admin-1',
    email: 'admin@sicae.edu',
    firstName: 'Ana',
    lastName: 'Pérez',
    roles: ['ADMIN'],
  };

  const studentUser: AuthUser = {
    id: 'user-2',
    email: 'ana@sicae.edu',
    firstName: 'Ana',
    lastName: 'López',
    roles: ['ESTUDIANTE'],
  };

  // Valores coherentes con el cálculo del repositorio: 2 absent / 8 total = 25%.
  const summary: AttendanceSummary = {
    total: 8,
    present: 3,
    absent: 2,
    justified: 1,
    late: 2,
    absenceRate: 25,
  };

  const query: AttendanceSummaryQuery = { studentId: 'student-1', termId: 'term-1' };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new AttendanceSummaryUseCase(attendance as unknown as AttendanceRepository);
  });

  it('devuelve totales y tasa de inasistencia calculados por el repositorio', async () => {
    attendance.summary.mockResolvedValue(summary);

    const result = await useCase.execute(query, admin);

    expect(attendance.summary).toHaveBeenCalledWith({
      studentId: 'student-1',
      termId: 'term-1',
    });
    expect(result).toEqual({
      total: 8,
      present: 3,
      absent: 2,
      justified: 1,
      late: 2,
      absenceRate: 25,
    });
  });

  it('propaga la tasa de inasistencia con dos decimales del repositorio', async () => {
    attendance.summary.mockResolvedValue({
      total: 3,
      present: 2,
      absent: 1,
      justified: 0,
      late: 0,
      absenceRate: 33.33,
    });

    const result = await useCase.execute({ studentId: 'student-1' }, admin);

    expect(attendance.summary).toHaveBeenCalledWith({
      studentId: 'student-1',
      termId: undefined,
    });
    expect(result.absenceRate).toBe(33.33);
  });

  it('fuerza el studentId del estudiante autenticado e ignora el solicitado', async () => {
    attendance.findStudentIdByEmail.mockResolvedValue('student-de-email');
    attendance.summary.mockResolvedValue(summary);

    const result = await useCase.execute({ studentId: 'otro-student' }, studentUser);

    expect(attendance.findStudentIdByEmail).toHaveBeenCalledWith('ana@sicae.edu');
    expect(attendance.summary).toHaveBeenCalledWith({
      studentId: 'student-de-email',
      termId: undefined,
    });
    expect(result).toBe(summary);
  });

  it('devuelve el resumen en ceros si no hay Student asociado al correo', async () => {
    attendance.findStudentIdByEmail.mockResolvedValue(null);

    const result = await useCase.execute(query, studentUser);

    expect(result).toEqual({
      total: 0,
      present: 0,
      absent: 0,
      justified: 0,
      late: 0,
      absenceRate: 0,
    });
    expect(attendance.summary).not.toHaveBeenCalled();
  });

  it('no restringe el filtro si el usuario tiene más roles además de ESTUDIANTE', async () => {
    attendance.summary.mockResolvedValue(summary);

    await useCase.execute(query, { ...studentUser, roles: ['ESTUDIANTE', 'DOCENTE'] });

    expect(attendance.findStudentIdByEmail).not.toHaveBeenCalled();
    expect(attendance.summary).toHaveBeenCalledWith({
      studentId: 'student-1',
      termId: 'term-1',
    });
  });
});
