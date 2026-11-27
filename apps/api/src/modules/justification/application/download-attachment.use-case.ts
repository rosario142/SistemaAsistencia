import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  JUSTIFICATION_REPOSITORY,
  type AttachmentForDownload,
  type JustificationRepository,
} from '../domain/ports/justification.repository';
import { assertCanAccessJustification } from './justification-access';

/** Resuelve un adjunto y verifica que el usuario pueda descargarlo. */
@Injectable()
export class DownloadAttachmentUseCase {
  constructor(
    @Inject(JUSTIFICATION_REPOSITORY) private readonly repository: JustificationRepository,
  ) {}

  async execute(id: string, user: AuthUser): Promise<AttachmentForDownload> {
    const attachment = await this.repository.findAttachmentForDownload(id);
    if (!attachment) {
      throw new NotFoundError('Adjunto de justificación', id);
    }

    await assertCanAccessJustification(this.repository, user, attachment.request.studentId);
    return attachment;
  }
}
