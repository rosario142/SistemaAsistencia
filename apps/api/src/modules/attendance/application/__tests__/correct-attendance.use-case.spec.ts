import { NotFoundError, ValidationError, type Clock } from '../../../../shared';
import { AuditService } from '../../../audit/application/audit.service';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  AttendanceRecordWithContext,
  AttendanceRepository,
} from '../../domain/ports/attendance.repository';
import {
  CorrectAttendanceUseCase,
  type CorrectAttendanceCommand,
} from '../correct-attendance.use-case';

describe('CorrectAttendanceUseCase', () => {
  const now = new Date('2026-03-09T15:30:00.000Z');
  const clock: Clock = {
    now: () => now,
    today: () => new Date('2026-03-09T00:00:00.000Z'),
  };

  const attendance = {
    findById: jest.fn(),
    correct: jest.fn(),
  };
  const audit = {
    record: jest.fn(),
  };

  let useCase: CorrectAttendanceUseCase;

  const user: AuthUser = {
    id: 'admin-1',
    email: 'admin@sicae.edu',
    firstName: 'Ana',
    lastName: 'Pérez',
    roles: ['ADMIN'],
  };

  const command: CorrectAttendanceCommand = {
    id: 'attendance-1',
    status: 'PRESENT',
    reason: '  Se validó el justificante  ',
  };

  const before = {
    id: 'attendance-1',
    sessionId: 'session-1',
    studentId: 'student-1',
    status: 'ABSENT',
    source: 'MANUAL',
    notes: null,
    markedAt: new Date('2026-03-09T14:00:00.000Z'),
    markedById: 'docente-1',
    correctedAt: null,
    correctionReason: null,
  } as unknown as AttendanceRecordWithContext;

  const after = {
    ...before,
    status: 'PRESENT',
    correctedAt: now,
    correctionReason: 'Se validó el justificante',
  } as unknown as AttendanceRecordWithContext;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CorrectAttendanceUseCase(
      attendance as unknown as AttendanceRepository,
      clock,
      audit as unknown as AuditService,
    );
  });

  it('guarda la razón y correctedAt con el reloj y registra la auditoría con before/after', async () => {
    attendance.findById.mockResolvedValue(before);
    attendance.correct.mockResolvedValue(after);
    audit.record.mockResolvedValue(undefined);

    const result = await useCase.execute(command, user);

    expect(attendance.findById).toHaveBeenCalledWith('attendance-1');
    expect(attendance.correct).toHaveBeenCalledWith(
      'attendance-1',
      'PRESENT',
      'Se validó el justificante',
      now,
    );
    expect(audit.record).toHaveBeenCalledWith({
      action: 'CORRECTED_ATTENDANCE',
      entityType: 'AttendanceRecord',
      entityId: 'attendance-1',
      before: {
        id: 'attendance-1',
        sessionId: 'session-1',
        studentId: 'student-1',
        status: 'ABSENT',
        source: 'MANUAL',
        notes: null,
        markedAt: '2026-03-09T14:00:00.000Z',
        markedById: 'docente-1',
        correctedAt: null,
        correctionReason: null,
      },
      after: {
        id: 'attendance-1',
        sessionId: 'session-1',
        studentId: 'student-1',
        status: 'PRESENT',
        source: 'MANUAL',
        notes: null,
        markedAt: '2026-03-09T14:00:00.000Z',
        markedById: 'docente-1',
        correctedAt: '2026-03-09T15:30:00.000Z',
        correctionReason: 'Se validó el justificante',
      },
      userId: 'admin-1',
    });
    expect(result).toBe(after);
  });

  it('no corrige ni audita si el registro no existe', async () => {
    attendance.findById.mockResolvedValue(null);

    await expect(useCase.execute(command, user)).rejects.toBeInstanceOf(NotFoundError);
    expect(attendance.correct).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la razón de la corrección está vacía', async () => {
    await expect(
      useCase.execute({ ...command, reason: '   ' }, user),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(attendance.findById).not.toHaveBeenCalled();
    expect(attendance.correct).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });
});
