import { NotFoundError, ValidationError, type Clock } from '../../../../shared';
import type { SessionRepository } from '../../domain/ports/session.repository';
import { CloseSessionUseCase } from '../close-session.use-case';

describe('CloseSessionUseCase', () => {
  const now = new Date('2026-03-09T16:00:00.000Z');
  const clock: Clock = {
    now: jest.fn(() => now),
    today: () => new Date('2026-03-09T00:00:00.000Z'),
  };

  const sessions = {
    findSessionById: jest.fn(),
    closeSession: jest.fn(),
  };

  let useCase: CloseSessionUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CloseSessionUseCase(sessions as unknown as SessionRepository, clock);
  });

  it('cierra la sesión fijando closedAt con el reloj y closedById con el usuario', async () => {
    const closed = { id: 'session-1', status: 'CLOSED', closedAt: now, closedById: 'teacher-1' };
    sessions.findSessionById.mockResolvedValue({ id: 'session-1', status: 'IN_PROGRESS' });
    sessions.closeSession.mockResolvedValue(closed);

    const result = await useCase.execute('session-1', 'teacher-1');

    expect(clock.now).toHaveBeenCalledTimes(1);
    expect(sessions.closeSession).toHaveBeenCalledWith('session-1', now, 'teacher-1');
    expect(result).toBe(closed);
  });

  it('lanza NotFoundError si la sesión no existe', async () => {
    sessions.findSessionById.mockResolvedValue(null);

    await expect(useCase.execute('missing-session', 'teacher-1')).rejects.toBeInstanceOf(NotFoundError);
    expect(sessions.closeSession).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la sesión ya estaba cerrada', async () => {
    sessions.findSessionById.mockResolvedValue({ id: 'session-1', status: 'CLOSED' });

    await expect(useCase.execute('session-1', 'teacher-1')).rejects.toBeInstanceOf(ValidationError);
    expect(sessions.closeSession).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la sesión nunca fue iniciada', async () => {
    sessions.findSessionById.mockResolvedValue({ id: 'session-1', status: 'SCHEDULED' });

    await expect(useCase.execute('session-1', 'teacher-1')).rejects.toBeInstanceOf(ValidationError);
    expect(sessions.closeSession).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la sesión fue cancelada', async () => {
    sessions.findSessionById.mockResolvedValue({ id: 'session-1', status: 'CANCELLED' });

    const error = await useCase.execute('session-1', 'teacher-1').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).toContain('cancelada');
    expect(sessions.closeSession).not.toHaveBeenCalled();
  });
});
