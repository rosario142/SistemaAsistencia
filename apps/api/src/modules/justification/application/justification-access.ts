import { ForbiddenError } from '../../../shared';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import type { JustificationRepository } from '../domain/ports/justification.repository';

/** ADMIN y COORDINADOR_ACADEMICO pueden operar sobre cualquier justificación. */
export function isJustificationManager(user: AuthUser): boolean {
  return (
    Array.isArray(user.roles) &&
    user.roles.some((role) => role === 'ADMIN' || role === 'COORDINADOR_ACADEMICO')
  );
}

/**
 * Verifica que el usuario sea administrativo o el estudiante dueño de la
 * justificación. Los roles administrativos resuelven por id sin usar el email.
 */
export async function assertCanAccessJustification(
  repository: JustificationRepository,
  user: AuthUser,
  studentId: string,
): Promise<void> {
  if (isJustificationManager(user)) return;

  const student = await repository.findStudentByEmail(user.email);
  if (!student || student.id !== studentId) {
    throw new ForbiddenError('No tienes permiso para acceder a esta justificación');
  }
}
