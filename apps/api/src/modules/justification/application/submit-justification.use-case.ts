import { Inject, Injectable } from '@nestjs/common';
import {
  ConflictError,
  CLOCK,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  type Clock,
} from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  JUSTIFICATION_REPOSITORY,
  type JustificationRepository,
  type JustificationWithAttachments,
  type UploadedFile,
} from '../domain/ports/justification.repository';
import { FileStorageService } from '../infrastructure/file-storage.service';
import { isJustificationManager } from './justification-access';

/** MIME types admitidos para los adjuntos de una justificación (RF-JU-01). */
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
/** Número máximo de adjuntos; coincide con el límite del interceptor y del SPA. */
export const MAX_ATTACHMENTS = 3;
/** RF-JU-01: 20 MB en TOTAL, no por archivo. */
export const MAX_TOTAL_BYTES = 20 * 1024 * 1024;

export interface SubmitJustificationCommand {
  attendanceRecordId: string;
  reason: string;
  files: UploadedFile[];
}

/**
 * Radica una justificación sobre una falta registrada. El registro debe existir,
 * estar ABSENT y pertenecer al estudiante autenticado (salvo roles directivos).
 */
@Injectable()
export class SubmitJustificationUseCase {
  constructor(
    @Inject(JUSTIFICATION_REPOSITORY) private readonly repository: JustificationRepository,
    private readonly storage: FileStorageService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: SubmitJustificationCommand,
    user: AuthUser,
  ): Promise<JustificationWithAttachments> {
    const record = await this.repository.findAttendanceRecordForSubmission(
      command.attendanceRecordId,
    );
    if (!record) {
      throw new NotFoundError('Registro de asistencia', command.attendanceRecordId);
    }
    if (record.status !== 'ABSENT') {
      throw new ValidationError('Sólo se pueden justificar registros en estado ABSENT');
    }

    // Para un estudiante, el email del usuario debe coincidir con el del registro.
    if (!isJustificationManager(user)) {
      const student = await this.repository.findStudentByEmail(user.email);
      if (!student || student.id !== record.studentId) {
        throw new ForbiddenError('El registro de asistencia no pertenece al estudiante autenticado');
      }
    }

    if (await this.repository.findJustificationByAttendanceRecordId(record.id)) {
      throw new ConflictError('Este registro de asistencia ya tiene una justificación');
    }

    const reason = command.reason?.trim();
    if (!reason) {
      throw new ValidationError('El motivo de la justificación es obligatorio');
    }

    const files = command.files ?? [];
    if (files.length > MAX_ATTACHMENTS) {
      throw new ValidationError(`Máximo ${MAX_ATTACHMENTS} adjuntos por justificación`);
    }
    // Se validan TODOS los MIME y el tamaño total antes de escribir en disco.
    for (const file of files) {
      if (!file || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
        throw new ValidationError('Los adjuntos deben ser PDF, JPEG o PNG');
      }
    }
    const totalBytes = files.reduce((sum, file) => sum + (file?.size ?? 0), 0);
    if (totalBytes > MAX_TOTAL_BYTES) {
      throw new ValidationError('El tamaño total de los adjuntos no puede superar 20 MB');
    }

    const now = this.clock.now();
    const stored = await this.storage.storeMany(files);

    try {
      return await this.repository.createJustification({
        attendanceRecordId: record.id,
        studentId: record.studentId,
        reason,
        submittedAt: now,
        attachments: stored.map((file) => ({ ...file, uploadedAt: now })),
      });
    } catch (error) {
      // Si falla la persistencia, eliminamos los archivos que ya se escribieron.
      await Promise.allSettled(stored.map((file) => this.storage.remove(file.filePath)));
      throw error;
    }
  }
}
