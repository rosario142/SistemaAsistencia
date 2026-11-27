import type { AttendancePolicy } from '@prisma/client';
import { ConflictError, NotFoundError, ValidationError } from '../../../../shared';
import type { CreatePolicyData, PolicyRepository } from '../../domain/ports/policy.repository';
import { CreatePolicyUseCase } from '../create-policy.use-case';

describe('CreatePolicyUseCase', () => {
  const policies = {
    careerExists: jest.fn(),
    findByName: jest.fn(),
    createPolicy: jest.fn(),
  };

  let useCase: CreatePolicyUseCase;

  const policy = {
    id: 'policy-1',
    name: 'Asistencia mínima 75%',
    maxAbsences: 3,
    absencePercentageThreshold: 25,
    toleranceMinutes: 10,
    active: true,
    createdAt: new Date('2026-03-01T00:00:00.000Z'),
    careerId: null,
  } as unknown as AttendancePolicy;

  const baseDto: CreatePolicyData = {
    name: '  Asistencia mínima 75%  ',
    maxAbsences: 3,
    absencePercentageThreshold: 25,
    toleranceMinutes: 10,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    policies.careerExists.mockResolvedValue(true);
    policies.findByName.mockResolvedValue(null);
    policies.createPolicy.mockResolvedValue(policy);
    useCase = new CreatePolicyUseCase(policies as unknown as PolicyRepository);
  });

  it('crea una política global con el nombre recortado y activa por defecto', async () => {
    const result = await useCase.execute(baseDto);

    expect(policies.careerExists).not.toHaveBeenCalled();
    expect(policies.findByName).toHaveBeenCalledWith('Asistencia mínima 75%', null);
    expect(policies.createPolicy).toHaveBeenCalledWith({
      ...baseDto,
      name: 'Asistencia mínima 75%',
      careerId: undefined,
      active: true,
    });
    expect(result).toBe(policy);
  });

  it('crea una política por carrera verificando que la carrera existe', async () => {
    const dto: CreatePolicyData = { ...baseDto, careerId: ' career-1 ', active: false };

    await useCase.execute(dto);

    expect(policies.careerExists).toHaveBeenCalledWith('career-1');
    expect(policies.findByName).toHaveBeenCalledWith('Asistencia mínima 75%', 'career-1');
    expect(policies.createPolicy).toHaveBeenCalledWith({
      ...dto,
      name: 'Asistencia mínima 75%',
      careerId: 'career-1',
      active: false,
    });
  });

  it('rechaza umbrales inválidos antes de consultar la persistencia', async () => {
    const invalidDtos: CreatePolicyData[] = [
      { ...baseDto, absencePercentageThreshold: 100.1 },
      { ...baseDto, absencePercentageThreshold: -1 },
      { ...baseDto, absencePercentageThreshold: Number.NaN },
      { ...baseDto, maxAbsences: -1 },
      { ...baseDto, toleranceMinutes: -1 },
    ];

    for (const dto of invalidDtos) {
      await expect(useCase.execute(dto)).rejects.toBeInstanceOf(ValidationError);
    }
    expect(policies.careerExists).not.toHaveBeenCalled();
    expect(policies.findByName).not.toHaveBeenCalled();
    expect(policies.createPolicy).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si la carrera indicada no existe', async () => {
    policies.careerExists.mockResolvedValue(false);

    await expect(useCase.execute({ ...baseDto, careerId: 'missing-career' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(policies.findByName).not.toHaveBeenCalled();
    expect(policies.createPolicy).not.toHaveBeenCalled();
  });

  it('lanza ConflictError si ya existe una política con el mismo nombre y ámbito', async () => {
    policies.findByName.mockResolvedValue(policy);

    await expect(useCase.execute(baseDto)).rejects.toBeInstanceOf(ConflictError);
    expect(policies.createPolicy).not.toHaveBeenCalled();
  });
});
