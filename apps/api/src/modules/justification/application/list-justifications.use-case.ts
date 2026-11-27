import { Inject, Injectable } from '@nestjs/common';
import { Page } from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import {
  JUSTIFICATION_REPOSITORY,
  type JustificationListFilter,
  type JustificationRepository,
  type JustificationWithAttachments,
} from '../domain/ports/justification.repository';
import { isJustificationManager } from './justification-access';

/** Listado paginado: directivos ven todo; el estudiante sólo sus solicitudes. */
@Injectable()
export class ListJustificationsUseCase {
  constructor(
    @Inject(JUSTIFICATION_REPOSITORY) private readonly repository: JustificationRepository,
  ) {}

  async execute(
    filter: JustificationListFilter,
    user: AuthUser,
  ): Promise<Page<JustificationWithAttachments>> {
    if (isJustificationManager(user)) {
      return this.repository.listJustifications(filter);
    }

    const student = await this.repository.findStudentByEmail(user.email);
    if (!student) {
      return Page.from([], 0, filter.page, filter.pageSize);
    }

    // Se ignora el `studentId` de la query para no filtrar ajenas: siempre el suyo.
    return this.repository.listJustifications({ ...filter, studentId: student.id });
  }
}
