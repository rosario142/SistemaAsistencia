import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { basename, resolve } from 'node:path';
import { Page } from '../../../shared';
import { DownloadAttachmentUseCase } from '../application/download-attachment.use-case';
import { GetJustificationUseCase } from '../application/get-justification.use-case';
import { ListJustificationsUseCase } from '../application/list-justifications.use-case';
import { ReviewJustificationUseCase } from '../application/review-justification.use-case';
import { SubmitJustificationUseCase } from '../application/submit-justification.use-case';
import type { UploadedFile } from '../domain/ports/justification.repository';
import { CurrentUser } from '../../identity/presentation/decorators/current-user.decorator';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import { ListJustificationsQueryDto } from './dto/list-justifications.query.dto';
import { ReviewJustificationDto } from './dto/review-justification.dto';
import { SubmitJustificationDto } from './dto/submit-justification.dto';
import { toJustificationResponse, type JustificationResponse } from './responses/justification.response';

@ApiTags('justifications')
@ApiBearerAuth()
@Controller('justifications')
export class JustificationsController {
  constructor(
    private readonly listJustificationsUseCase: ListJustificationsUseCase,
    private readonly submitJustificationUseCase: SubmitJustificationUseCase,
    private readonly getJustificationUseCase: GetJustificationUseCase,
    private readonly reviewJustificationUseCase: ReviewJustificationUseCase,
    private readonly downloadAttachmentUseCase: DownloadAttachmentUseCase,
  ) {}

  @Get()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'ESTUDIANTE')
  @ApiOperation({ summary: 'Listado paginado de justificaciones (estudiante: sólo las suyas)' })
  async list(
    @Query() query: ListJustificationsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Page<JustificationResponse>> {
    const page = await this.listJustificationsUseCase.execute(
      {
        page: query.page,
        pageSize: query.pageSize,
        status: query.status,
        studentId: query.studentId,
      },
      user,
    );
    return Page.from(page.items.map(toJustificationResponse), page.total, page.page, page.pageSize);
  }

  @Post()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'ESTUDIANTE')
  @UseInterceptors(
    FilesInterceptor('attachments[]', 10, {
      limits: { fileSize: 20 * 1024 * 1024, files: 10 }, // 20 MB por archivo, máximo 10
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        attendanceRecordId: { type: 'string' },
        reason: { type: 'string' },
        'attachments[]': { type: 'array', items: { type: 'string', format: 'binary' } },
      },
      required: ['attendanceRecordId', 'reason'],
    },
  })
  @ApiOperation({ summary: 'Radica una justificación con adjuntos opcionales (PDF/JPEG/PNG)' })
  async submit(
    @Body() dto: SubmitJustificationDto,
    @UploadedFiles() files: UploadedFile[],
    @CurrentUser() user: AuthUser,
  ): Promise<JustificationResponse> {
    const justification = await this.submitJustificationUseCase.execute(
      {
        attendanceRecordId: dto.attendanceRecordId,
        reason: dto.reason,
        files: normalizeFiles(files),
      },
      user,
    );
    return toJustificationResponse(justification);
  }

  // Esta ruta va ANTES de `:id` para que el parámetro no capture "attachments".
  @Get('attachments/:id')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'ESTUDIANTE')
  @ApiOperation({ summary: 'Sirve un adjunto de justificación en línea' })
  async download(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
  ): Promise<void> {
    const attachment = await this.downloadAttachmentUseCase.execute(id, user);
    const safeName = basename(attachment.fileName).replace(/["\r\n]/g, '_');

    res.setHeader('Content-Type', attachment.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
    res.sendFile(resolve(attachment.filePath));
  }

  @Get(':id')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO', 'ESTUDIANTE')
  @ApiOperation({ summary: 'Obtiene una justificación por id' })
  async getById(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ): Promise<JustificationResponse> {
    const justification = await this.getJustificationUseCase.execute(id, user);
    return toJustificationResponse(justification);
  }

  @Patch(':id/review')
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO')
  @ApiOperation({ summary: 'Aprueba o rechaza una justificación (ADMIN / COORDINADOR_ACADEMICO)' })
  async review(
    @Param('id') id: string,
    @Body() dto: ReviewJustificationDto,
    @CurrentUser() user: AuthUser,
  ): Promise<JustificationResponse> {
    const justification = await this.reviewJustificationUseCase.execute(
      id,
      { decision: dto.decision, comment: dto.comment },
      user,
    );
    return toJustificationResponse(justification);
  }
}

/** Multer entrega un arreglo; se normaliza por si el campo viene vacío o agrupado. */
function normalizeFiles(value: unknown): UploadedFile[] {
  if (Array.isArray(value)) return value as UploadedFile[];
  if (value && typeof value === 'object') {
    return Object.values(value as Record<string, UploadedFile[]>).flat();
  }
  return [];
}
