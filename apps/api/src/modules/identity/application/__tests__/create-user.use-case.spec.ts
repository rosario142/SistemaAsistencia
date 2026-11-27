import type { RoleName } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../../../shared';
import type { UserEntity } from '../../domain/entities/user.entity';
import type { PasswordHasher } from '../../domain/ports/password-hasher';
import type { UserRepository } from '../../domain/ports/user.repository';
import { CreateUserUseCase, type CreateUserCommand } from '../create-user.use-case';

describe('CreateUserUseCase', () => {
  const users = { findByEmail: jest.fn(), findRolesByNames: jest.fn(), create: jest.fn() };
  const hasher = { hash: jest.fn() };

  let useCase: CreateUserUseCase;

  const command: CreateUserCommand = {
    email: '  ANA@SICAE.EDU  ',
    firstName: '  Ana  ',
    lastName: '  Pérez  ',
    password: 'ClaveSegura123',
    roleNames: ['ESTUDIANTE', 'DOCENTE'],
  };

  const createdUser = { id: 'user-1', email: 'ana@sicae.edu' } as unknown as UserEntity;

  beforeEach(() => {
    jest.clearAllMocks();
    users.findByEmail.mockResolvedValue(null);
    users.findRolesByNames.mockResolvedValue([
      { id: 'role-student', name: 'ESTUDIANTE' },
      { id: 'role-teacher', name: 'DOCENTE' },
    ]);
    hasher.hash.mockResolvedValue('$argon2id$fake');
    users.create.mockResolvedValue(createdUser);
    useCase = new CreateUserUseCase(
      users as unknown as UserRepository,
      hasher as unknown as PasswordHasher,
    );
  });

  it('normaliza y deduplica los datos, aplica el hash y crea el usuario', async () => {
    const result = await useCase.execute({ ...command, roleNames: ['ESTUDIANTE', 'ESTUDIANTE'] });

    expect(users.findByEmail).toHaveBeenCalledWith('ana@sicae.edu');
    expect(users.findRolesByNames).toHaveBeenCalledWith(['ESTUDIANTE']);
    expect(hasher.hash).toHaveBeenCalledWith('ClaveSegura123');
    expect(users.create).toHaveBeenCalledWith({
      email: 'ana@sicae.edu',
      firstName: 'Ana',
      lastName: 'Pérez',
      passwordHash: '$argon2id$fake',
      roleNames: ['ESTUDIANTE'],
    });
    expect(result).toBe(createdUser);
  });

  it('lanza ConflictError si el email ya está registrado', async () => {
    users.findByEmail.mockResolvedValue(createdUser);

    const error = await useCase.execute(command).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as Error).message).toContain('ana@sicae.edu');
    expect(users.findRolesByNames).not.toHaveBeenCalled();
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(users.create).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError con el rol inexistente y no crea el usuario', async () => {
    users.findRolesByNames.mockResolvedValue([{ id: 'role-student', name: 'ESTUDIANTE' }]);

    const error = await useCase
      .execute({ ...command, roleNames: ['ESTUDIANTE', 'DIRECTOR' as unknown as RoleName] })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(NotFoundError);
    expect((error as Error).message).toContain('DIRECTOR');
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(users.create).not.toHaveBeenCalled();
  });
});
