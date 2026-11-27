import { ConflictError, NotFoundError, ValidationError } from '../../../../shared';
import type { CareerRepository } from '../../domain/ports/career.repository';
import { CreateTermUseCase, type CreateTermCommand } from '../create-term.use-case';

describe('CreateTermUseCase', () => {
  const careers = {
    careerExists: jest.fn(),
    findTermByName: jest.fn(),
    createTerm: jest.fn(),
  };

  let useCase: CreateTermUseCase;

  const command: CreateTermCommand = {
    careerId: 'career-1',
    name: '  Primer semestre 2026  ',
    startDate: new Date('2026-01-01T00:00:00.000Z'),
    endDate: new Date('2026-06-30T00:00:00.000Z'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CreateTermUseCase(careers as unknown as CareerRepository);
  });

  it('crea el periodo con el nombre recortado cuando la carrera existe y no hay duplicado', async () => {
    const created = { id: 'term-1', name: 'Primer semestre 2026' };
    careers.careerExists.mockResolvedValue(true);
    careers.findTermByName.mockResolvedValue(null);
    careers.createTerm.mockResolvedValue(created);

    const result = await useCase.execute(command);

    expect(careers.findTermByName).toHaveBeenCalledWith('career-1', 'Primer semestre 2026');
    expect(careers.createTerm).toHaveBeenCalledWith({
      careerId: 'career-1',
      name: 'Primer semestre 2026',
      startDate: command.startDate,
      endDate: command.endDate,
    });
    expect(result).toBe(created);
  });

  it('lanza NotFoundError si la carrera no existe', async () => {
    careers.careerExists.mockResolvedValue(false);

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(NotFoundError);
    expect(careers.findTermByName).not.toHaveBeenCalled();
    expect(careers.createTerm).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la fecha de inicio no es anterior a la de fin', async () => {
    careers.careerExists.mockResolvedValue(true);

    await expect(
      useCase.execute({ ...command, endDate: command.startDate }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(careers.findTermByName).not.toHaveBeenCalled();
    expect(careers.createTerm).not.toHaveBeenCalled();
  });

  it('lanza ConflictError si el periodo ya existe en la carrera', async () => {
    careers.careerExists.mockResolvedValue(true);
    careers.findTermByName.mockResolvedValue({ id: 'term-1' });

    const error = await useCase.execute(command).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain('Primer semestre 2026');
    expect(careers.createTerm).not.toHaveBeenCalled();
  });
});
