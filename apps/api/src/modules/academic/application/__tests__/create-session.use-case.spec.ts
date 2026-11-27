import { ConflictError, NotFoundError } from '../../../../shared';
import type { SectionRepository } from '../../domain/ports/section.repository';
import type { SessionRepository } from '../../domain/ports/session.repository';
import { CreateSessionUseCase, type CreateSessionCommand } from '../create-session.use-case';

describe('CreateSessionUseCase', () => {
  const sessions = {
    findConflictingSession: jest.fn(),
    createSession: jest.fn(),
  };
  const sections = {
    sectionExists: jest.fn(),
  };

  let useCase: CreateSessionUseCase;

  const command: CreateSessionCommand = {
    sectionId: 'section-1',
    date: new Date('2026-03-09T00:00:00.000Z'),
    topic: '  Patrones de diseño  ',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CreateSessionUseCase(
      sessions as unknown as SessionRepository,
      sections as unknown as SectionRepository,
    );
  });

  it('programa la sesión normalizando el tema cuando no hay conflicto', async () => {
    const created = { id: 'session-1', sectionId: 'section-1' };
    sections.sectionExists.mockResolvedValue(true);
    sessions.findConflictingSession.mockResolvedValue(null);
    sessions.createSession.mockResolvedValue(created);

    const result = await useCase.execute(command);

    expect(sessions.findConflictingSession).toHaveBeenCalledWith('section-1', command.date);
    expect(sessions.createSession).toHaveBeenCalledWith({
      sectionId: 'section-1',
      date: command.date,
      topic: 'Patrones de diseño',
    });
    expect(result).toBe(created);
  });

  it('omite el tema si está vacío', async () => {
    sections.sectionExists.mockResolvedValue(true);
    sessions.findConflictingSession.mockResolvedValue(null);
    sessions.createSession.mockResolvedValue({ id: 'session-2' });

    await useCase.execute({ ...command, topic: '   ' });

    expect(sessions.createSession).toHaveBeenCalledWith({
      sectionId: 'section-1',
      date: command.date,
      topic: undefined,
    });
  });

  it('lanza NotFoundError si la sección no existe', async () => {
    sections.sectionExists.mockResolvedValue(false);

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(NotFoundError);
    expect(sessions.findConflictingSession).not.toHaveBeenCalled();
    expect(sessions.createSession).not.toHaveBeenCalled();
  });

  it('lanza ConflictError si ya hay una sesión para la sección en esa fecha', async () => {
    sections.sectionExists.mockResolvedValue(true);
    sessions.findConflictingSession.mockResolvedValue({ id: 'session-otra' });

    const error = await useCase.execute(command).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect(sessions.createSession).not.toHaveBeenCalled();
  });
});
