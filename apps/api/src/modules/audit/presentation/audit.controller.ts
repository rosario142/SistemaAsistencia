import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Page } from '../../../shared';
import { ListAuditUseCase } from '../application/list-audit.use-case';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import { ListAuditQueryDto } from './dto/list-audit.query.dto';
import { toAuditLogResponse, type AuditLogResponse } from './responses/audit.response';

@ApiTags('audit')
@ApiBearerAuth()
@Controller('audit')
export class AuditController {
  constructor(private readonly listAudit: ListAuditUseCase) {}

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Consulta paginada del log de auditoría (solo ADMIN)' })
  async list(@Query() query: ListAuditQueryDto): Promise<Page<AuditLogResponse>> {
    const page = await this.listAudit.execute({
      page: query.page,
      pageSize: query.pageSize,
      entityType: query.entityType,
      userId: query.userId,
    });
    return Page.from(
      page.items.map(toAuditLogResponse),
      page.total,
      page.page,
      page.pageSize,
    );
  }
}
