import type { CareerRepository, TermListFilter } from '../../domain/ports/career.repository';
import { ListTermsUseCase } from '../list-terms.use-case';

describe('ListTermsUseCase', () => {
  const careers = {
    listTerms: jest.fn(),
  };

  let useCase: ListTermsUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new ListTermsUseCase(careers as unknown as CareerRepository);
  });

  it('delega el filtro por carrera y la paginación al repositorio', async () => {
    const filter: TermListFilter = { careerId: 'career-1', page: 3, pageSize: 5 };
    const page = { items: [{ id: 'term-1' }], total: 1, page: 3, pageSize: 5 };
    careers.listTerms.mockResolvedValue(page);

    const result = await useCase.execute(filter);

    expect(careers.listTerms).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega el listado global cuando no se filtra por carrera', async () => {
    const filter: TermListFilter = { page: 1, pageSize: 20 };
    careers.listTerms.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20 });

    await useCase.execute(filter);

    expect(careers.listTerms).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
  });
});
