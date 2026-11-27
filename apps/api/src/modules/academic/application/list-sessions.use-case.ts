import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import { SESSION_REPOSITORY, type SessionListFilter, type SessionRepository, type SessionWithSection } from '../domain/ports/session.repository';

/**
 * Listado paginado de sesiones.
 * Un usuario con rol DOCENTE (y sin rol administrativo) sólo ve las sesiones
 * de las secciones que imparte (`section.teacherId = user.id`), aunque tenga
 * otros roles no administrativos.
 */
@Injectable()
export class ListSessionsUseCase {
  constructor(@Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository) {}

  execute(filter: SessionListFilter, user: AuthUser): Promise<Page<SessionWithSection>> {
    // Los roles administrativos tienen prioridad sobre DOCENTE cuando un
    // usuario tiene varios roles a la vez.
    const isAdministrative = user.roles.some(
      (role) => role === 'ADMIN' || role === 'COORDINADOR_ACADEMICO',
    );
    const isTeacher = !isAdministrative && user.roles.includes('DOCENTE');
    return this.sessions.listSessions({
      ...filter,
      teacherId: isTeacher ? user.id : filter.teacherId,
    });
  }
}
