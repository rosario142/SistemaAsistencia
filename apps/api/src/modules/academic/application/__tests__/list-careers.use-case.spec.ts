import type { CareerListFilter, CareerRepository } from '../../domain/ports/career.repository';
import { ListCareersUseCase } from '../list-careers.use-case';

describe('ListCareersUseCase', () => {
  const careers = {
    listCareers: jest.fn(),
  };

  let useCase: ListCareersUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListCareersUseCase(careers as unknown as CareerRepository);
  });

  it('delega el filtro de búsqueda y estado sin alterarlo', async () => {
    const filter: CareerListFilter = { q: 'ingeniería', active: true, page: 2, pageSize: 10 };
    const page = { items: [{ id: 'career-1' }], total: 1, page: 2, pageSize: 10 };
    careers.listCareers.mockResolvedValue(page);

    const result = await useCase.execute(filter);

    expect(careers.listCareers).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega también cuando sólo se indican los parámetros de paginación', async () => {
    const filter: CareerListFilter = { page: 1, pageSize: 20 };
    const page = { items: [], total: 0, page: 1, pageSize: 20 };
    careers.listCareers.mockResolvedValue(page);

    const result = await useCase.execute(filter);

    expect(careers.listCareers).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
    expect(result).toBe(page);
  });
});
