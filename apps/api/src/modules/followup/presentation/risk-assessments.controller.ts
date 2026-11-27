import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Page } from '../../../shared';
import { ListRiskAssessmentsUseCase } from '../application/list-risk-assessments.use-case';
import {
  type RunRiskAssessmentResult,
  RunRiskAssessmentUseCase,
} from '../application/run-risk-assessment.use-case';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import { ListRiskAssessmentsQueryDto } from './dto/list-risk-assessments.query.dto';
import { RunRiskAssessmentDto } from './dto/run-risk-assessment.dto';
import {
  toRiskAssessmentResponse,
  type RiskAssessmentResponse,
} from './responses/risk-assessment.response';

/** Resultado agregado documentado en Swagger. */
class RunRiskAssessmentResponse {
  @ApiProperty({ example: 25, description: 'Estudiantes evaluados' })
  evaluated: number;

  @ApiProperty({ example: 4, description: 'Alertas realmente creadas' })
  alertsCreated: number;
}

/** Endpoints de evaluación de riesgo. */
@ApiTags('followup')
@ApiBearerAuth()
@Controller('risk-assessments')
export class RiskAssessmentsController {
  constructor(
    private readonly listRiskAssessmentsUseCase: ListRiskAssessmentsUseCase,
    private readonly runRiskAssessmentUseCase: RunRiskAssessmentUseCase,
  ) {}

  @Get()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @ApiOperation({ summary: 'Listado paginado de evaluaciones de riesgo' })
  async list(
    @Query() query: ListRiskAssessmentsQueryDto,
  ): Promise<Page<RiskAssessmentResponse>> {
    const page = await this.listRiskAssessmentsUseCase.execute({
      page: query.page,
      pageSize: query.pageSize,
      level: query.level,
      studentId: query.studentId,
    });
    return Page.from(
      page.items.map(toRiskAssessmentResponse),
      page.total,
      page.page,
      page.pageSize,
    );
  }

  @Post('run')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ejecuta la evaluación de riesgo (ADMIN / COORDINADOR_ACADEMICO)' })
  @ApiOkResponse({ type: RunRiskAssessmentResponse })
  async run(@Body() dto: RunRiskAssessmentDto): Promise<RunRiskAssessmentResult> {
    return this.runRiskAssessmentUseCase.execute(dto);
  }
}
