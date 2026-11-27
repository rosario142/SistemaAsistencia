import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, ValidationError } from '../../../shared';
import type { UserEntity } from '../domain/entities/user.entity';
import { USER_REPOSITORY, type UserRepository } from '../domain/ports/user.repository';

/**
 * Activa o desactiva un usuario (RF-ID-03).
 * Un ADMIN no puede desactivarse a sí mismo para no quedarse sin acceso.
 */
@Injectable()
export class SetUserActiveUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async execute(id: string, active: boolean, currentUserId: string): Promise<UserEntity> {
    if (!active && id === currentUserId) {
      throw new ValidationError('No puedes desactivar tu propio usuario');
    }

    const user = await this.users.findByIdWithRoles(id);
    if (!user) throw new NotFoundError('Usuario', id);
    if (user.active === active) return user;

    return this.users.setActive(id, active);
  }
}
