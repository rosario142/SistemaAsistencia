import type { Alert } from '@prisma/client';
import { NotFoundError, ValidationError, type Clock } from '../../../../shared';
import type { AlertRepository } from '../../domain/ports/alert.repository';
import { AcknowledgeAlertUseCase } from '../acknowledge-alert.use-case';

describe('AcknowledgeAlertUseCase', () => {
  const now = new Date('2026-03-09T14:00:00.000Z');
  const clock: Clock = {
    now: () => now,
    today: () => new Date('2026-03-09T00:00:00.000Z'),
  };

  const alerts = {
    findAlertById: jest.fn(),
    acknowledgeAlert: jest.fn(),
  };

  let useCase: AcknowledgeAlertUseCase;

  const openAlert = {
    id: 'alert-1',
    status: 'OPEN',
    acknowledgedAt: null,
    resolvedAt: null,
  } as unknown as Alert;

  const acknowledgedAlert = {
    ...openAlert,
    status: 'ACKNOWLEDGED',
    acknowledgedAt: now,
  } as unknown as Alert;

  beforeEach(() => {
    jest.clearAllMocks();
    alerts.findAlertById.mockResolvedValue(openAlert);
    alerts.acknowledgeAlert.mockResolvedValue(acknowledgedAlert);
    useCase = new AcknowledgeAlertUseCase(alerts as unknown as AlertRepository, clock);
  });

  it('reconoce una alerta OPEN y fija acknowledgedAt con el reloj de dominio', async () => {
    const result = await useCase.execute('alert-1', 'user-1');

    expect(alerts.findAlertById).toHaveBeenCalledWith('alert-1');
    expect(alerts.acknowledgeAlert).toHaveBeenCalledWith('alert-1', now);
    expect(result.status).toBe('ACKNOWLEDGED');
    expect(result.acknowledgedAt).toEqual(now);
  });

  it('es idempotente si la alerta ya estaba ACKNOWLEDGED', async () => {
    alerts.findAlertById.mockResolvedValue(acknowledgedAlert);

    const result = await useCase.execute('alert-1', 'user-1');

    expect(alerts.acknowledgeAlert).not.toHaveBeenCalled();
    expect(result).toBe(acknowledgedAlert);
  });

  it('lanza ValidationError si se intenta reconocer una alerta RESOLVED', async () => {
    alerts.findAlertById.mockResolvedValue({ ...openAlert, status: 'RESOLVED', resolvedAt: now });

    await expect(useCase.execute('alert-1', 'user-1')).rejects.toBeInstanceOf(ValidationError);
    expect(alerts.acknowledgeAlert).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si la alerta no existe', async () => {
    alerts.findAlertById.mockResolvedValue(null);

    await expect(useCase.execute('missing-alert', 'user-1')).rejects.toBeInstanceOf(NotFoundError);
    expect(alerts.acknowledgeAlert).not.toHaveBeenCalled();
  });
});
