import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  CLOCK,
  NotFoundError,
  TRANSACTION_RUNNER,
  ValidationError,
  type Clock,
  type TransactionRunner,
} from '../../../shared';
import { AuditService } from '../../audit/application/audit.service';
import type { AuditContext } from '../../audit/domain/ports/audit.repository';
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
 * y el cambio de estado del registro de asistencia; la auditoría se escribe en
 * ESA MISMA transacción (RNF-06) y el interceptor global omite la ruta.
 * La notificación por correo queda fuera: es de degradación elegante (RF-JU-05).
 */
@Injectable()
export class ReviewJustificationUseCase {
  private readonly logger = new Logger(ReviewJustificationUseCase.name);

  constructor(
    @Inject(JUSTIFICATION_REPOSITORY) private readonly repository: JustificationRepository,
    @Inject(TRANSACTION_RUNNER) private readonly txRunner: TransactionRunner,
    private readonly audit: AuditService,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    id: string,
    command: ReviewJustificationCommand,
    user: AuthUser,
    context: AuditContext = {},
  ): Promise<JustificationWithAttachments> {
    const result = await this.txRunner.run(async (tx) => {
      const current = await this.repository.findJustificationById(id, tx);
      if (!current) throw new NotFoundError('Justificación', id);
      if (current.status !== 'PENDING') {
        throw new ValidationError('La justificación ya fue revisada');
      }

      const reviewed = await this.repository.reviewJustification(
        {
          id,
          decision: command.decision,
          comment: command.comment?.trim() || undefined,
          reviewedById: user.id,
          reviewedAt: this.clock.now(),
        },
        tx,
      );
      if (!reviewed) throw new NotFoundError('Justificación', id);

      await this.audit.recordInTx(tx, {
        action: 'REVIEWED_JUSTIFICATION',
        entityType: 'JustificationRequest',
        entityId: id,
        before: reviewed.before,
        after: reviewed.after,
        userId: user.id,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
      });

      return reviewed;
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
