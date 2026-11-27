import type { Alert } from '@prisma/client';
import { NotFoundError, type Clock } from '../../../../shared';
import type { AlertRepository } from '../../domain/ports/alert.repository';
import { ResolveAlertUseCase } from '../resolve-alert.use-case';

describe('ResolveAlertUseCase', () => {
  const now = new Date('2026-03-09T15:00:00.000Z');
  const clock: Clock = {
    now: () => now,
    today: () => new Date('2026-03-09T00:00:00.000Z'),
  };

  const alerts = {
    findAlertById: jest.fn(),
    resolveAlert: jest.fn(),
  };

  let useCase: ResolveAlertUseCase;

  const openAlert = {
    id: 'alert-1',
    status: 'OPEN',
    acknowledgedAt: null,
    resolvedAt: null,
  } as unknown as Alert;

  const acknowledgedAlert = {
    ...openAlert,
    status: 'ACKNOWLEDGED',
    acknowledgedAt: new Date('2026-03-09T14:00:00.000Z'),
  } as unknown as Alert;

  const resolvedAlert = { ...acknowledgedAlert, status: 'RESOLVED', resolvedAt: now } as unknown as Alert;

  beforeEach(() => {
    jest.clearAllMocks();
    alerts.findAlertById.mockResolvedValue(openAlert);
    alerts.resolveAlert.mockResolvedValue(resolvedAlert);
    useCase = new ResolveAlertUseCase(alerts as unknown as AlertRepository, clock);
  });

  it('resuelve una alerta OPEN y fija resolvedAt con el reloj de dominio', async () => {
    const result = await useCase.execute('alert-1', 'user-1');

    expect(alerts.findAlertById).toHaveBeenCalledWith('alert-1');
    expect(alerts.resolveAlert).toHaveBeenCalledWith('alert-1', now);
    expect(result.status).toBe('RESOLVED');
    expect(result.resolvedAt).toEqual(now);
  });

  it('permite pasar de ACKNOWLEDGED a RESOLVED sin volver a reconocer la alerta', async () => {
    alerts.findAlertById.mockResolvedValue(acknowledgedAlert);

    const result = await useCase.execute('alert-1', 'user-1');

    expect(alerts.resolveAlert).toHaveBeenCalledWith('alert-1', now);
    expect(result.status).toBe('RESOLVED');
  });

  it('es idempotente si la alerta ya estaba RESOLVED', async () => {
    alerts.findAlertById.mockResolvedValue(resolvedAlert);

    const result = await useCase.execute('alert-1', 'user-1');

    expect(alerts.resolveAlert).not.toHaveBeenCalled();
    expect(result).toBe(resolvedAlert);
  });

  it('lanza NotFoundError si la alerta no existe', async () => {
    alerts.findAlertById.mockResolvedValue(null);

    await expect(useCase.execute('missing-alert', 'user-1')).rejects.toBeInstanceOf(NotFoundError);
    expect(alerts.resolveAlert).not.toHaveBeenCalled();
  });
});
