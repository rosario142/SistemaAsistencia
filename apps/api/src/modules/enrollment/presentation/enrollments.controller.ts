import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Page } from '../../../shared';
import { CreateEnrollmentUseCase } from '../application/create-enrollment.use-case';
import { ListEnrollmentsUseCase } from '../application/list-enrollments.use-case';
import { CurrentUser } from '../../identity/presentation/decorators/current-user.decorator';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';
import { ListEnrollmentsQueryDto } from './dto/list-enrollments.query.dto';
import { toEnrollmentResponse, type EnrollmentResponse } from './responses/enrollment.response';

@ApiTags('enrollment')
@ApiBearerAuth()
@Controller('enrollments')
export class EnrollmentsController {
  constructor(
    private readonly createEnrollmentUseCase: CreateEnrollmentUseCase,
    private readonly listEnrollmentsUseCase: ListEnrollmentsUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listado paginado de matrículas' })
  async list(@Query() query: ListEnrollmentsQueryDto): Promise<Page<EnrollmentResponse>> {
    const page = await this.listEnrollmentsUseCase.execute({
      page: query.page,
      pageSize: query.pageSize,
      sectionId: query.sectionId,
      studentId: query.studentId,
      status: query.status,
    });
    return Page.from(page.items.map(toEnrollmentResponse), page.total, page.page, page.pageSize);
  }

  @Post()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO')
  @ApiOperation({ summary: 'Matricula a un estudiante en una sección (ADMIN / COORDINADOR_ACADEMICO)' })
  async create(
    @Body() dto: CreateEnrollmentDto,
    // Usuario autenticado disponible para futura auditoría; el modelo no tiene creador.
    @CurrentUser() _user: AuthUser,
  ): Promise<EnrollmentResponse> {
    const enrollment = await this.createEnrollmentUseCase.execute({
      studentId: dto.studentId,
      sectionId: dto.sectionId,
    });
    return toEnrollmentResponse(enrollment);
  }
}
