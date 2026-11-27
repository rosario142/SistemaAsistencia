import type { AttendancePolicy } from '@prisma/client';
import { Page } from '../../../../shared';
import type { PolicyListFilter, PolicyRepository } from '../../domain/ports/policy.repository';
import { ListPoliciesUseCase } from '../list-policies.use-case';

describe('ListPoliciesUseCase', () => {
  const policies = {
    listPolicies: jest.fn(),
  };

  let useCase: ListPoliciesUseCase;

  const policy = { id: 'policy-1', name: 'Política global' } as unknown as AttendancePolicy;
  const page = Page.from([policy], 1, 2, 10);

  beforeEach(() => {
    jest.clearAllMocks();
    policies.listPolicies.mockResolvedValue(page);
    useCase = new ListPoliciesUseCase(policies as unknown as PolicyRepository);
  });

  it('delega el filtro de activas, carrera y paginación al repositorio', async () => {
    const filter: PolicyListFilter = { page: 2, pageSize: 10, active: true, careerId: 'career-1' };

    const result = await useCase.execute(filter);

    expect(policies.listPolicies).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega el listado sin filtros opcionales', async () => {
    const filter: PolicyListFilter = { page: 1, pageSize: 20 };

    await useCase.execute(filter);

    expect(policies.listPolicies).toHaveBeenCalledWith(filter);
  });
});
