import { Inject, Injectable } from '@nestjs/common';
import type { Alert } from '@prisma/client';
import { CLOCK, NotFoundError, type Clock } from '../../../shared';
import {
  ALERT_REPOSITORY,
  type AlertRepository,
} from '../domain/ports/alert.repository';

/** Marca una alerta como RESOLVED y fija `resolvedAt` con el reloj de dominio. */
@Injectable()
export class ResolveAlertUseCase {
  constructor(
    @Inject(ALERT_REPOSITORY) private readonly alerts: AlertRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** `actorId` se recibe por trazabilidad; la auditoría HTTP la registra el interceptor. */
  async execute(alertId: string, _actorId?: string): Promise<Alert> {
    const alert = await this.alerts.findAlertById(alertId);
    if (!alert) throw new NotFoundError('Alerta', alertId);
    if (alert.status === 'RESOLVED') return alert;

    return this.alerts.resolveAlert(alertId, this.clock.now());
  }
}
