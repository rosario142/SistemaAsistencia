import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AttendancePolicy } from '@prisma/client';
import type { Request } from 'express';
import { Page } from '../../../shared';
import { setAuditSnapshot } from '../../audit/audit.interceptor';
import { CreatePolicyUseCase } from '../application/create-policy.use-case';
import { ListPoliciesUseCase } from '../application/list-policies.use-case';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { ListPoliciesQueryDto } from './dto/list-policies.query.dto';
import { toPolicyResponse, type PolicyResponse } from './responses/policy.response';

/** Endpoints de políticas de asistencia (ruta relativa; prefijo global en main.ts). */
@ApiTags('followup')
@ApiBearerAuth()
@Controller('policies')
export class PoliciesController {
  constructor(
    private readonly createPolicyUseCase: CreatePolicyUseCase,
    private readonly listPoliciesUseCase: ListPoliciesUseCase,
  ) {}

  @Get()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @ApiOperation({ summary: 'Listado paginado de políticas de asistencia' })
  async list(@Query() query: ListPoliciesQueryDto): Promise<Page<PolicyResponse>> {
    const page = await this.listPoliciesUseCase.execute({
      page: query.page,
      pageSize: query.pageSize,
    });
    return Page.from(page.items.map(toPolicyResponse), page.total, page.page, page.pageSize);
  }

  @Post()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO')
  @ApiOperation({ summary: 'Crea una política de asistencia (ADMIN / COORDINADOR_ACADEMICO)' })
  async create(
    @Body() dto: CreatePolicyDto,
    @Req() request: Request,
  ): Promise<PolicyResponse> {
    const policy: AttendancePolicy = await this.createPolicyUseCase.execute(dto);
    const response = toPolicyResponse(policy);
    // Una creación no tiene estado previo: se registra el objeto creado.
    setAuditSnapshot(request, { after: response });
    return response;
  }
}
