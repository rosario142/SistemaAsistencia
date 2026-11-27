import { Controller, Get, HttpCode, HttpStatus, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { AttendanceBySectionUseCase } from '../application/attendance-by-section.use-case';
import { ExportAttendanceUseCase } from '../application/export-attendance.use-case';
import { StudentRiskUseCase } from '../application/student-risk.use-case';
import { TeacherLoadUseCase } from '../application/teacher-load.use-case';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import { ExportFormat, ExportAttendanceQueryDto } from './dto/export-attendance.query.dto';
import {
  AttendanceBySectionQueryDto,
  StudentRiskQueryDto,
  TeacherLoadQueryDto,
} from './dto/report.query.dto';
import {
  AttendanceBySectionReportResponse,
  StudentRiskReportResponse,
  TeacherLoadReportResponse,
  toAttendanceBySectionReportResponse,
  toStudentRiskReportResponse,
  toTeacherLoadReportResponse,
} from './responses/report.response';

/** Parte de fecha usada en el nombre del archivo descargable (YYYY-MM-DD). */
function dateFilePart(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString().slice(0, 10);
}

/** Endpoints de los reportes SICAE (prefijo global `/api/v1` aplicado en main.ts). */
@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(
    private readonly attendanceBySectionUseCase: AttendanceBySectionUseCase,
    private readonly studentRiskUseCase: StudentRiskUseCase,
    private readonly teacherLoadUseCase: TeacherLoadUseCase,
    private readonly exportAttendanceUseCase: ExportAttendanceUseCase,
  ) {}

  @Get('attendance-by-section')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @ApiOperation({ summary: 'Asistencia de una sección agrupada por fecha' })
  @ApiOkResponse({ type: AttendanceBySectionReportResponse })
  async attendanceBySection(
    @Query() query: AttendanceBySectionQueryDto,
  ): Promise<AttendanceBySectionReportResponse> {
    const report = await this.attendanceBySectionUseCase.execute({
      sectionId: query.sectionId,
      from: query.from,
      to: query.to,
    });
    return toAttendanceBySectionReportResponse(report);
  }

  @Get('student-risk')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @ApiOperation({ summary: 'Última evaluación de riesgo de cada estudiante' })
  @ApiOkResponse({ type: StudentRiskReportResponse })
  async studentRisk(@Query() query: StudentRiskQueryDto): Promise<StudentRiskReportResponse> {
    const rows = await this.studentRiskUseCase.execute({ careerId: query.careerId });
    return toStudentRiskReportResponse(rows);
  }

  @Get('teacher-load')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @ApiOperation({ summary: 'Secciones y matrículas activas por docente de un periodo' })
  @ApiOkResponse({ type: TeacherLoadReportResponse })
  async teacherLoad(@Query() query: TeacherLoadQueryDto): Promise<TeacherLoadReportResponse> {
    const rows = await this.teacherLoadUseCase.execute({ termId: query.termId });
    return toTeacherLoadReportResponse(rows);
  }

  @Get('export/attendance')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'DOCENTE')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Descarga el reporte de asistencia en XLSX o PDF' })
  @ApiProduces(
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/pdf',
  )
  @ApiOkResponse({ description: 'Archivo de asistencia (Content-Disposition: attachment)' })
  async exportAttendance(
    @Query() query: ExportAttendanceQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Buffer> {
    // El enum de la capa de presentación se traduce al tipo literal del dominio.
    const format = query.format === ExportFormat.PDF ? 'pdf' : 'xlsx';
    const file = await this.exportAttendanceUseCase.execute({
      sectionId: query.sectionId,
      from: query.from,
      to: query.to,
      format,
    });

    res.setHeader(
      'Content-Type',
      format === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="asistencia-${query.sectionId}-${dateFilePart(query.from)}-${dateFilePart(query.to)}.${format}"`,
    );

    return file;
  }
}
