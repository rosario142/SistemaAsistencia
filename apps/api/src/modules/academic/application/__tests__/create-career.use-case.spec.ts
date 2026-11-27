import { ConflictError } from '../../../../shared';
import type { CareerRepository, CreateCareerData } from '../../domain/ports/career.repository';
import { CreateCareerUseCase } from '../create-career.use-case';

describe('CreateCareerUseCase', () => {
  const careers = {
    findCareerByCode: jest.fn(),
    createCareer: jest.fn(),
  };

  let useCase: CreateCareerUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CreateCareerUseCase(careers as unknown as CareerRepository);
  });

  it('normaliza los datos y crea la carrera si el código está libre', async () => {
    const created = { id: 'career-1', code: 'ING', name: 'Ingeniería', degree: 'Licenciatura' };
    careers.findCareerByCode.mockResolvedValue(null);
    careers.createCareer.mockResolvedValue(created);

    const dto: CreateCareerData = {
      code: '  ING  ',
      name: '  Ingeniería  ',
      degree: '  Licenciatura  ',
    };

    const result = await useCase.execute(dto);

    expect(careers.findCareerByCode).toHaveBeenCalledWith('ING');
    expect(careers.createCareer).toHaveBeenCalledWith({
      code: 'ING',
      name: 'Ingeniería',
      degree: 'Licenciatura',
    });
    expect(result).toBe(created);
  });

  it('omite el grado cuando no se informa o sólo contiene espacios', async () => {
    careers.findCareerByCode.mockResolvedValue(null);
    careers.createCareer.mockResolvedValue({ id: 'career-2' });

    await useCase.execute({ code: 'ADM', name: 'Administración', degree: '   ' });

    expect(careers.createCareer).toHaveBeenCalledWith({
      code: 'ADM',
      name: 'Administración',
      degree: undefined,
    });
  });

  it('lanza ConflictError si ya existe una carrera con el código', async () => {
    careers.findCareerByCode.mockResolvedValue({ id: 'career-1', code: 'ING' });

    const error = await useCase
      .execute({ code: ' ING ', name: 'Ingeniería' })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain('ING');
    expect(careers.createCareer).not.toHaveBeenCalled();
  });
});
