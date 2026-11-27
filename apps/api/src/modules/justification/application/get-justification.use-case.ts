import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  JUSTIFICATION_REPOSITORY,
  type JustificationRepository,
  type JustificationWithAttachments,
} from '../domain/ports/justification.repository';
import { assertCanAccessJustification } from './justification-access';

/** Consulta de una justificación por id con control de propiedad. */
@Injectable()
export class GetJustificationUseCase {
  constructor(
    @Inject(JUSTIFICATION_REPOSITORY) private readonly repository: JustificationRepository,
  ) {}

  async execute(id: string, user: AuthUser): Promise<JustificationWithAttachments> {
    const justification = await this.repository.findJustificationById(id);
    if (!justification) {
      throw new NotFoundError('Justificación', id);
    }

    await assertCanAccessJustification(this.repository, user, justification.studentId);
    return justification;
  }
}
