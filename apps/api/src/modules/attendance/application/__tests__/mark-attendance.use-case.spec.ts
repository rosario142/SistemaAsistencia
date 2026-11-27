import { NotFoundError, ValidationError, type Clock } from '../../../../shared';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  AttendanceRecordWithContext,
  AttendanceRepository,
  MarkSessionContext,
} from '../../domain/ports/attendance.repository';
import { MarkAttendanceUseCase, type MarkAttendanceCommand } from '../mark-attendance.use-case';

describe('MarkAttendanceUseCase', () => {
  const now = new Date('2026-03-09T14:00:00.000Z');
  const clock: Clock = {
    now: () => now,
    today: () => new Date('2026-03-09T00:00:00.000Z'),
  };

  const attendance = {
    findMarkSession: jest.fn(),
    findStudentById: jest.fn(),
    findActiveEnrollment: jest.fn(),
    upsertMark: jest.fn(),
  };

  let useCase: MarkAttendanceUseCase;

  const user: AuthUser = {
    id: 'user-1',
    email: 'docente@sicae.edu',
    firstName: 'María',
    lastName: 'Gómez',
    roles: ['DOCENTE'],
  };

  const session = {
    id: 'session-1',
    sectionId: 'section-1',
    status: 'IN_PROGRESS',
  } as unknown as MarkSessionContext;

  const markedRecord = { id: 'attendance-1' } as unknown as AttendanceRecordWithContext;

  const command: MarkAttendanceCommand = {
    sessionId: 'session-1',
    studentId: 'student-1',
    status: 'PRESENT',
    source: 'QR',
    notes: '  llegó puntual  ',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new MarkAttendanceUseCase(attendance as unknown as AttendanceRepository, clock);
  });

  it('marca la asistencia con la matrícula activa, el marcador y la hora del reloj', async () => {
    attendance.findMarkSession.mockResolvedValue(session);
    attendance.findStudentById.mockResolvedValue({ id: 'student-1' });
    attendance.findActiveEnrollment.mockResolvedValue({ id: 'enrollment-1' });
    attendance.upsertMark.mockResolvedValue(markedRecord);

    const result = await useCase.execute(command, user);

    expect(attendance.findMarkSession).toHaveBeenCalledWith('session-1');
    expect(attendance.findStudentById).toHaveBeenCalledWith('student-1');
    expect(attendance.findActiveEnrollment).toHaveBeenCalledWith('section-1', 'student-1');
    expect(attendance.upsertMark).toHaveBeenCalledWith({
      sessionId: 'session-1',
      studentId: 'student-1',
      status: 'PRESENT',
      source: 'QR',
      notes: 'llegó puntual',
      enrollmentId: 'enrollment-1',
      markedById: 'user-1',
      markedAt: now,
    });
    expect(result).toBe(markedRecord);
  });

  it('no registra marcador si el usuario sólo tiene el rol ESTUDIANTE', async () => {
    attendance.findMarkSession.mockResolvedValue(session);
    attendance.findStudentById.mockResolvedValue({ id: 'student-1' });
    attendance.findActiveEnrollment.mockResolvedValue({ id: 'enrollment-1' });
    attendance.upsertMark.mockResolvedValue(markedRecord);

    await useCase.execute(command, { ...user, roles: ['ESTUDIANTE'] });

    expect(attendance.upsertMark).toHaveBeenCalledWith(
      expect.objectContaining({ markedById: undefined, markedAt: now }),
    );
  });

  it('lanza NotFoundError si la sesión no existe', async () => {
    attendance.findMarkSession.mockResolvedValue(null);

    await expect(useCase.execute(command, user)).rejects.toBeInstanceOf(NotFoundError);
    expect(attendance.findStudentById).not.toHaveBeenCalled();
    expect(attendance.upsertMark).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la sesión está cerrada', async () => {
    attendance.findMarkSession.mockResolvedValue({ ...session, status: 'CLOSED' });

    const error = await useCase.execute(command, user).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).toContain('IN_PROGRESS');
    expect(attendance.findStudentById).not.toHaveBeenCalled();
    expect(attendance.upsertMark).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si el estudiante no existe', async () => {
    attendance.findMarkSession.mockResolvedValue(session);
    attendance.findStudentById.mockResolvedValue(null);

    await expect(useCase.execute(command, user)).rejects.toBeInstanceOf(NotFoundError);
    expect(attendance.findActiveEnrollment).not.toHaveBeenCalled();
    expect(attendance.upsertMark).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si el estudiante no tiene matrícula ACTIVA en la sección', async () => {
    attendance.findMarkSession.mockResolvedValue(session);
    attendance.findStudentById.mockResolvedValue({ id: 'student-1' });
    attendance.findActiveEnrollment.mockResolvedValue(null);

    await expect(useCase.execute(command, user)).rejects.toBeInstanceOf(ValidationError);
    expect(attendance.upsertMark).not.toHaveBeenCalled();
  });
});
