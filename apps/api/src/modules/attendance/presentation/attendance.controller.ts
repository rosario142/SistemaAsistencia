import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { Page } from '../../../shared';
import { auditContextFrom } from '../../audit/audit-context';
import { AttendanceSummaryUseCase } from '../application/attendance-summary.use-case';
import { BulkMarkUseCase } from '../application/bulk-mark.use-case';
import { CorrectAttendanceUseCase } from '../application/correct-attendance.use-case';
import { ListAttendanceUseCase } from '../application/list-attendance.use-case';
import { MarkAttendanceUseCase } from '../application/mark-attendance.use-case';
import { CurrentUser } from '../../identity/presentation/decorators/current-user.decorator';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import { AttendanceSummaryQueryDto } from './dto/attendance-summary.query.dto';
import { BulkMarkDto } from './dto/bulk-mark.dto';
import { CorrectAttendanceDto } from './dto/correct-attendance.dto';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { ListAttendanceQueryDto } from './dto/list-attendance.query.dto';
import {
  AttendanceRecordResponse,
  AttendanceSummaryResponse,
  BulkMarkResponse,
  toAttendanceRecordResponse,
  toAttendanceSummaryResponse,
} from './responses/attendance.response';

/** Endpoints de asistencia (ruta relativa; el prefijo /api/v1 se aplica en main.ts). */
@ApiTags('attendance')
@ApiBearerAuth()
@Controller('attendance')
export class AttendanceController {
  constructor(
    private readonly listAttendanceUseCase: ListAttendanceUseCase,
    private readonly markAttendanceUseCase: MarkAttendanceUseCase,
    private readonly bulkMarkUseCase: BulkMarkUseCase,
    private readonly correctAttendanceUseCase: CorrectAttendanceUseCase,
    private readonly attendanceSummaryUseCase: AttendanceSummaryUseCase,
  ) {}

  @Get()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE', 'ESTUDIANTE')
  @ApiOperation({ summary: 'Listado paginado de registros (ESTUDIANTE: sólo los suyos)' })
  @ApiOkResponse({ type: AttendanceRecordResponse })
  async list(
    @Query() query: ListAttendanceQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<AttendanceRecordResponse>> {
    const page = await this.listAttendanceUseCase.execute(
      {
        page: query.page,
        pageSize: query.pageSize,
        sessionId: query.sessionId,
        studentId: query.studentId,
        status: query.status,
      },
      user,
    );
    return Page.from(page.items.map(toAttendanceRecordResponse), page.total, page.page, page.pageSize);
  }

  @Post()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @ApiOperation({ summary: 'Marca individual de asistencia en una sesión en curso' })
  @ApiCreatedResponse({ type: AttendanceRecordResponse })
  async mark(
    @Body() dto: CreateAttendanceDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AttendanceRecordResponse> {
    const record = await this.markAttendanceUseCase.execute(dto, user);
    return toAttendanceRecordResponse(record);
  }

  @Post('bulk')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Marcado masivo en una sola transacción' })
  @ApiOkResponse({ type: BulkMarkResponse })
  bulk(
    @Body() dto: BulkMarkDto,
    @CurrentUser() user: AuthUser,
  ): Promise<BulkMarkResponse> {
    return this.bulkMarkUseCase.execute(dto, user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO')
  @ApiOperation({ summary: 'Corrige el estado de un registro y deja constancia en auditoría' })
  @ApiOkResponse({ type: AttendanceRecordResponse })
  async correct(
    @Param('id') id: string,
    @Body() dto: CorrectAttendanceDto,
    @CurrentUser() user: AuthUser,
    @Req() request: Request,
  ): Promise<AttendanceRecordResponse> {
    const record = await this.correctAttendanceUseCase.execute(
      { id, status: dto.status, reason: dto.reason },
      user,
      auditContextFrom(request),
    );
    return toAttendanceRecordResponse(record);
  }

  @Get('summary')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE', 'ESTUDIANTE')
  @ApiOperation({ summary: 'Resumen de asistencia por estudiante (ESTUDIANTE: el suyo)' })
  @ApiOkResponse({ type: AttendanceSummaryResponse })
  async summary(
    @Query() query: AttendanceSummaryQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AttendanceSummaryResponse> {
    const summary = await this.attendanceSummaryUseCase.execute(
      { studentId: query.studentId, termId: query.termId },
      user,
    );
    return toAttendanceSummaryResponse(summary);
  }
}
