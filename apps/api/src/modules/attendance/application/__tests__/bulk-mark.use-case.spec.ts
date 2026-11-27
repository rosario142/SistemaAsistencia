import { NotFoundError, ValidationError, type Clock } from '../../../../shared';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  AttendanceRepository,
  BulkMarkResult,
  CreateMarkData,
  MarkSessionContext,
} from '../../domain/ports/attendance.repository';
import { BulkMarkUseCase, type BulkMarkCommand } from '../bulk-mark.use-case';

describe('BulkMarkUseCase', () => {
  const now = new Date('2026-03-09T14:00:00.000Z');
  const clock: Clock = {
    now: () => now,
    today: () => new Date('2026-03-09T00:00:00.000Z'),
  };

  const attendance = {
    findMarkSession: jest.fn(),
    findExistingStudentIds: jest.fn(),
    findActiveEnrollments: jest.fn(),
    bulkMark: jest.fn(),
  };

  let useCase: BulkMarkUseCase;

  const user: AuthUser = {
    id: 'user-1',
    email: 'admin@sicae.edu',
    firstName: 'Ana',
    lastName: 'Pérez',
    roles: ['ADMIN'],
  };

  const session = {
    id: 'session-1',
    sectionId: 'section-1',
    status: 'IN_PROGRESS',
  } as unknown as MarkSessionContext;

  const command: BulkMarkCommand = {
    sessionId: 'session-1',
    marks: [
      { studentId: 'student-1', status: 'PRESENT' },
      { studentId: 'student-2', status: 'ABSENT' },
      { studentId: 'student-3', status: 'LATE' },
    ],
  };

  const enrollments = [
    { id: 'enrollment-1', studentId: 'student-1' },
    { id: 'enrollment-2', studentId: 'student-2' },
    { id: 'enrollment-3', studentId: 'student-3' },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new BulkMarkUseCase(attendance as unknown as AttendanceRepository, clock);
  });

  it('persiste todos los registros en una sola llamada y devuelve created/updated', async () => {
    attendance.findMarkSession.mockResolvedValue(session);
    attendance.findExistingStudentIds.mockResolvedValue([
      'student-1',
      'student-2',
      'student-3',
    ]);
    attendance.findActiveEnrollments.mockResolvedValue(enrollments);
    attendance.bulkMark.mockResolvedValue({ created: 2, updated: 1 });

    const result: BulkMarkResult = await useCase.execute(command, user);

    expect(attendance.findExistingStudentIds).toHaveBeenCalledWith([
      'student-1',
      'student-2',
      'student-3',
    ]);
    expect(attendance.findActiveEnrollments).toHaveBeenCalledWith('section-1', [
      'student-1',
      'student-2',
      'student-3',
    ]);

    const marks: CreateMarkData[] = [
      {
        sessionId: 'session-1',
        studentId: 'student-1',
        status: 'PRESENT',
        enrollmentId: 'enrollment-1',
        markedById: 'user-1',
        markedAt: now,
      },
      {
        sessionId: 'session-1',
        studentId: 'student-2',
        status: 'ABSENT',
        enrollmentId: 'enrollment-2',
        markedById: 'user-1',
        markedAt: now,
      },
      {
        sessionId: 'session-1',
        studentId: 'student-3',
        status: 'LATE',
        enrollmentId: 'enrollment-3',
        markedById: 'user-1',
        markedAt: now,
      },
    ];
    expect(attendance.bulkMark).toHaveBeenCalledWith({ sessionId: 'session-1', marks });
    expect(result).toEqual({ created: 2, updated: 1 });
  });

  it('prevalece la última marca de un estudiante repetido', async () => {
    attendance.findMarkSession.mockResolvedValue(session);
    attendance.findExistingStudentIds.mockResolvedValue(['student-1']);
    attendance.findActiveEnrollments.mockResolvedValue([enrollments[0]]);
    attendance.bulkMark.mockResolvedValue({ created: 0, updated: 1 });

    await useCase.execute(
      {
        sessionId: 'session-1',
        marks: [
          { studentId: 'student-1', status: 'PRESENT' },
          { studentId: 'student-1', status: 'LATE' },
        ],
      },
      user,
    );

    expect(attendance.findExistingStudentIds).toHaveBeenCalledWith(['student-1']);
    expect(attendance.bulkMark).toHaveBeenCalledWith({
      sessionId: 'session-1',
      marks: [
        {
          sessionId: 'session-1',
          studentId: 'student-1',
          status: 'LATE',
          enrollmentId: 'enrollment-1',
          markedById: 'user-1',
          markedAt: now,
        },
      ],
    });
  });

  it('lanza NotFoundError si la sesión no existe', async () => {
    attendance.findMarkSession.mockResolvedValue(null);

    await expect(useCase.execute(command, user)).rejects.toBeInstanceOf(NotFoundError);
    expect(attendance.findExistingStudentIds).not.toHaveBeenCalled();
    expect(attendance.bulkMark).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la sesión no está IN_PROGRESS', async () => {
    attendance.findMarkSession.mockResolvedValue({ ...session, status: 'CLOSED' });

    const error = await useCase.execute(command, user).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).toContain('IN_PROGRESS');
    expect(attendance.findExistingStudentIds).not.toHaveBeenCalled();
    expect(attendance.bulkMark).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si alguno de los estudiantes no existe', async () => {
    attendance.findMarkSession.mockResolvedValue(session);
    attendance.findExistingStudentIds.mockResolvedValue(['student-1', 'student-3']);

    await expect(useCase.execute(command, user)).rejects.toBeInstanceOf(NotFoundError);
    expect(attendance.findActiveEnrollments).not.toHaveBeenCalled();
    expect(attendance.bulkMark).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si algún estudiante no tiene matrícula ACTIVA', async () => {
    attendance.findMarkSession.mockResolvedValue(session);
    attendance.findExistingStudentIds.mockResolvedValue([
      'student-1',
      'student-2',
      'student-3',
    ]);
    attendance.findActiveEnrollments.mockResolvedValue(enrollments.slice(0, 2));

    const error = await useCase.execute(command, user).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).toContain('student-3');
    expect(attendance.bulkMark).not.toHaveBeenCalled();
  });
});
