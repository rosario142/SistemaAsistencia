import { Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Alert } from '@prisma/client';
import { Page } from '../../../shared';
import { AcknowledgeAlertUseCase } from '../application/acknowledge-alert.use-case';
import { ListAlertsUseCase } from '../application/list-alerts.use-case';
import { ResolveAlertUseCase } from '../application/resolve-alert.use-case';
import { CurrentUser } from '../../identity/presentation/decorators/current-user.decorator';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import { ListAlertsQueryDto } from './dto/list-alerts.query.dto';
import { toAlertResponse, type AlertResponse } from './responses/alert.response';

/** Endpoints de alertas de seguimiento. */
@ApiTags('followup')
@ApiBearerAuth()
@Controller('alerts')
export class AlertsController {
  constructor(
    private readonly listAlertsUseCase: ListAlertsUseCase,
    private readonly acknowledgeAlertUseCase: AcknowledgeAlertUseCase,
    private readonly resolveAlertUseCase: ResolveAlertUseCase,
  ) {}

  @Get()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @ApiOperation({ summary: 'Listado paginado de alertas' })
  async list(@Query() query: ListAlertsQueryDto): Promise<Page<AlertResponse>> {
    const page = await this.listAlertsUseCase.execute({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status,
      severity: query.severity,
    });
    return Page.from(page.items.map(toAlertResponse), page.total, page.page, page.pageSize);
  }

  @Patch(':id/ack')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO')
  @ApiOperation({ summary: 'Reconoce una alerta → ACKNOWLEDGED (ADMIN / COORDINADOR_ACADEMICO)' })
  async acknowledge(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<AlertResponse> {
    const alert: Alert = await this.acknowledgeAlertUseCase.execute(id, user.id);
    return toAlertResponse(alert);
  }

  @Patch(':id/resolve')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO')
  @ApiOperation({ summary: 'Resuelve una alerta → RESOLVED (ADMIN / COORDINADOR_ACADEMICO)' })
  async resolve(@Param('id') id: string, @CurrentUser() user: AuthUser): Promise<AlertResponse> {
    const alert: Alert = await this.resolveAlertUseCase.execute(id, user.id);
    return toAlertResponse(alert);
  }
}
