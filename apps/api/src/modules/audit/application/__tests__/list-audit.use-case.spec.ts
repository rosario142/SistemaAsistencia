import type { AuditListFilter, AuditRepository } from '../../domain/ports/audit.repository';
import { ListAuditUseCase } from '../list-audit.use-case';

describe('ListAuditUseCase', () => {
  const repository = {
    list: jest.fn(),
  };

  let useCase: ListAuditUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListAuditUseCase(repository as unknown as AuditRepository);
  });

  it('delega los filtros de entidad y usuario junto con la paginación', async () => {
    const filter: AuditListFilter = {
      entityType: 'AttendanceRecord',
      userId: 'admin-1',
      page: 3,
      pageSize: 50,
    };
    const page = { items: [{ id: 'audit-1' }], total: 1, page: 3, pageSize: 50 };
    repository.list.mockResolvedValue(page);

    const result = await useCase.execute(filter);

    expect(repository.list).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega la paginación cuando no hay filtros opcionales', async () => {
    const filter: AuditListFilter = { page: 1, pageSize: 20 };
    repository.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });

    await useCase.execute(filter);

    expect(repository.list).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
  });

  it('propaga los errores de consulta del repositorio', async () => {
    repository.list.mockRejectedValue(new Error('DB no disponible'));

    await expect(useCase.execute({ page: 1, pageSize: 20 })).rejects.toThrow('DB no disponible');
  });
});
