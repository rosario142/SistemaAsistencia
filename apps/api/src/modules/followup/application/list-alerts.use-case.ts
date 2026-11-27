import { Inject, Injectable } from '@nestjs/common';
import type { Alert } from '@prisma/client';
import type { Page } from '../../../shared';
import {
  ALERT_REPOSITORY,
  type AlertListFilter,
  type AlertRepository,
} from '../domain/ports/alert.repository';

/** Listado paginado de alertas de seguimiento. */
@Injectable()
export class ListAlertsUseCase {
  constructor(@Inject(ALERT_REPOSITORY) private readonly alerts: AlertRepository) {}

  execute(filter: AlertListFilter): Promise<Page<Alert>> {
    return this.alerts.listAlerts(filter);
  }
}
