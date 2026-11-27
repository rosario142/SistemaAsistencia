import { Logger } from '@nestjs/common';
import { UnauthorizedError, type PrismaService } from '../../../../shared';
import type { UserEntity } from '../../domain/entities/user.entity';
import type { PasswordHasher } from '../../domain/ports/password-hasher';
import type { TokenService } from '../../domain/ports/token.service';
import type { UserRepository } from '../../domain/ports/user.repository';
import { LoginUseCase } from '../login.use-case';

describe('LoginUseCase', () => {
  const users = { findByEmail: jest.fn() };
  const hasher = { verify: jest.fn() };
  const tokens = { sign: jest.fn(), verify: jest.fn() };
  const prisma = { auditLog: { create: jest.fn() } };

  let useCase: LoginUseCase;

  const activeUser: UserEntity = {
    id: 'user-1',
    email: 'ana@sicae.edu',
    passwordHash: '$argon2id$fake',
    firstName: 'Ana',
    lastName: 'Pérez',
    active: true,
    mustChangePassword: false,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    roles: [{ id: 'role-student', name: 'ESTUDIANTE' }],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    users.findByEmail.mockResolvedValue(activeUser);
    hasher.verify.mockResolvedValue(true);
    tokens.sign.mockResolvedValue('jwt-firmado');
    prisma.auditLog.create.mockResolvedValue({ id: 'audit-1' });
    useCase = new LoginUseCase(
      users as unknown as UserRepository,
      hasher as unknown as PasswordHasher,
      tokens as unknown as TokenService,
      prisma as unknown as PrismaService,
    );
  });

  it('normaliza el email, verifica la contraseña y emite el token con los roles', async () => {
    const result = await useCase.execute('  ANA@SICAE.EDU  ', 'ClaveSegura123');

    expect(users.findByEmail).toHaveBeenCalledWith('ana@sicae.edu');
    expect(hasher.verify).toHaveBeenCalledWith('$argon2id$fake', 'ClaveSegura123');
    expect(tokens.sign).toHaveBeenCalledWith({
      sub: 'user-1',
      email: 'ana@sicae.edu',
      roles: ['ESTUDIANTE'],
    });
    expect(result).toEqual({ accessToken: 'jwt-firmado', user: activeUser });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: { action: 'LOGIN', entityType: 'User', userId: 'user-1' },
    });
  });

  it('rechaza una contraseña incorrecta con el mismo error que un usuario inexistente', async () => {
    hasher.verify.mockResolvedValue(false);

    const wrongPasswordError = await useCase
      .execute('ana@sicae.edu', 'incorrecta')
      .catch((caught: unknown) => caught);
    users.findByEmail.mockResolvedValue(null);
    const missingUserError = await useCase
      .execute('ana@sicae.edu', 'incorrecta')
      .catch((caught: unknown) => caught);

    expect(wrongPasswordError).toBeInstanceOf(UnauthorizedError);
    expect(missingUserError).toBeInstanceOf(UnauthorizedError);
    expect((wrongPasswordError as Error).message).toBe((missingUserError as Error).message);
    expect(hasher.verify).toHaveBeenCalledTimes(1);
    expect(tokens.sign).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('rechaza a un usuario inactivo con el mismo error genérico y sin verificar el hash', async () => {
    users.findByEmail.mockResolvedValue({ ...activeUser, active: false });

    const error = await useCase
      .execute('ana@sicae.edu', 'ClaveSegura123')
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnauthorizedError);
    expect((error as Error).message).toBe('Credenciales inválidas');
    expect(hasher.verify).not.toHaveBeenCalled();
    expect(tokens.sign).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('no interrumpe el login si falla la auditoría', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    prisma.auditLog.create.mockRejectedValue(new Error('BD caída'));

    await expect(useCase.execute('ana@sicae.edu', 'ClaveSegura123')).resolves.toEqual({
      accessToken: 'jwt-firmado',
      user: activeUser,
    });
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
