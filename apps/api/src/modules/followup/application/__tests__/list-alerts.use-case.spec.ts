import type { Alert } from '@prisma/client';
import { Page } from '../../../../shared';
import type { AlertListFilter, AlertRepository } from '../../domain/ports/alert.repository';
import { ListAlertsUseCase } from '../list-alerts.use-case';

describe('ListAlertsUseCase', () => {
  const alerts = {
    listAlerts: jest.fn(),
  };

  let useCase: ListAlertsUseCase;

  const alert = { id: 'alert-1', status: 'OPEN' } as unknown as Alert;
  const page = Page.from([alert], 1, 1, 20);

  beforeEach(() => {
    jest.clearAllMocks();
    alerts.listAlerts.mockResolvedValue(page);
    useCase = new ListAlertsUseCase(alerts as unknown as AlertRepository);
  });

  it('delega el filtro por estado, severidad y paginación al repositorio', async () => {
    const filter: AlertListFilter = {
      status: 'OPEN',
      severity: 'HIGH',
      page: 1,
      pageSize: 20,
    };

    const result = await useCase.execute(filter);

    expect(alerts.listAlerts).toHaveBeenCalledWith(filter);
    expect(result).toBe(page);
  });

  it('delega el listado sin filtros opcionales', async () => {
    const filter: AlertListFilter = { page: 2, pageSize: 50 };

    await useCase.execute(filter);

    expect(alerts.listAlerts).toHaveBeenCalledWith(filter);
  });
});
