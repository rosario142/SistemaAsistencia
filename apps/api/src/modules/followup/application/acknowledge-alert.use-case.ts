import { Inject, Injectable } from '@nestjs/common';
import type { Alert } from '@prisma/client';
import { CLOCK, NotFoundError, ValidationError, type Clock } from '../../../shared';
import {
  ALERT_REPOSITORY,
  type AlertRepository,
} from '../domain/ports/alert.repository';

/** Marca una alerta como ACKNOWLEDGED y fija `acknowledgedAt` con el reloj de dominio. */
@Injectable()
export class AcknowledgeAlertUseCase {
  constructor(
    @Inject(ALERT_REPOSITORY) private readonly alerts: AlertRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** `actorId` se recibe por trazabilidad; la auditoría HTTP la registra el interceptor. */
  async execute(alertId: string, _actorId?: string): Promise<Alert> {
    const alert = await this.alerts.findAlertById(alertId);
    if (!alert) throw new NotFoundError('Alerta', alertId);
    if (alert.status === 'RESOLVED') {
      throw new ValidationError('La alerta ya fue resuelta y no puede reconocerse');
    }
    if (alert.status === 'ACKNOWLEDGED') return alert;

    return this.alerts.acknowledgeAlert(alertId, this.clock.now());
  }
}
