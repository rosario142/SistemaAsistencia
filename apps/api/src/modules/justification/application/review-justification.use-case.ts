import { Inject, Injectable, Logger } from '@nestjs/common';
import { CLOCK, NotFoundError, ValidationError, type Clock } from '../../../shared';
import { AuditService } from '../../audit/application/audit.service';
import { MAILER, type Mailer } from '../../identity/domain/ports/mailer';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  JUSTIFICATION_REPOSITORY,
  type JustificationDecision,
  type JustificationRepository,
  type JustificationWithAttachments,
} from '../domain/ports/justification.repository';

export interface ReviewJustificationCommand {
  decision: JustificationDecision;
  comment?: string;
}

/**
 * Aprueba o rechaza una justificación. El repositorio hace atómica la decisión
 * y el cambio de estado del registro de asistencia; aquí se registra la auditoría
 * de negocio (el interceptor global omite esta ruta para no duplicarla).
 */
@Injectable()
export class ReviewJustificationUseCase {
  private readonly logger = new Logger(ReviewJustificationUseCase.name);

  constructor(
    @Inject(JUSTIFICATION_REPOSITORY) private readonly repository: JustificationRepository,
    private readonly audit: AuditService,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    id: string,
    command: ReviewJustificationCommand,
    user: AuthUser,
  ): Promise<JustificationWithAttachments> {
    const current = await this.repository.findJustificationById(id);
    if (!current) throw new NotFoundError('Justificación', id);
    if (current.status !== 'PENDING') {
      throw new ValidationError('La justificación ya fue revisada');
    }

    const result = await this.repository.reviewJustification({
      id,
      decision: command.decision,
      comment: command.comment?.trim() || undefined,
      reviewedById: user.id,
      reviewedAt: this.clock.now(),
    });
    if (!result) {
      throw new NotFoundError('Justificación', id);
    }

    await this.audit.record({
      action: 'REVIEWED_JUSTIFICATION',
      entityType: 'JustificationRequest',
      entityId: id,
      before: result.before,
      after: result.after,
      userId: user.id,
    });

    // RF-JU-05: la notificación es de degradación elegante; un fallo de SMTP
    // no debe deshacer una decisión ya persistida.
    const email = await this.repository.findStudentEmailById(result.after.studentId);
    if (email) {
      try {
        await this.mailer.sendJustificationDecision({
          to: email,
          decision: command.decision,
          reason: result.after.reason,
          comment: command.comment?.trim() || undefined,
        });
      } catch (error) {
        this.logger.error(
          `No se pudo notificar la decisión de la justificación ${id}: ${String(error)}`,
        );
      }
    }

    return result.after;
  }
}
