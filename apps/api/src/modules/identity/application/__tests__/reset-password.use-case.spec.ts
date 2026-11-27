import { createHash } from 'node:crypto';
import { ValidationError, type Clock, type PrismaService } from '../../../../shared';
import type { PasswordHasher } from '../../domain/ports/password-hasher';
import { ResetPasswordUseCase } from '../reset-password.use-case';

describe('ResetPasswordUseCase', () => {
  const now = new Date('2026-03-09T14:00:00.000Z');
  const clock: Clock = { now: () => now, today: () => new Date('2026-03-09T00:00:00.000Z') };

  const hasher = { hash: jest.fn() };
  const prisma = {
    passwordResetToken: { findFirst: jest.fn(), updateMany: jest.fn() },
    user: { update: jest.fn() },
    $transaction: jest.fn(),
  };

  let useCase: ResetPasswordUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.passwordResetToken.findFirst.mockResolvedValue({ id: 'token-1', userId: 'user-1' });
    hasher.hash.mockResolvedValue('$argon2id$nuevo');
    prisma.user.update.mockResolvedValue({ id: 'user-1' });
    prisma.passwordResetToken.updateMany.mockResolvedValue({ count: 1 });
    prisma.$transaction.mockResolvedValue([]);
    useCase = new ResetPasswordUseCase(
      hasher as unknown as PasswordHasher,
      clock,
      prisma as unknown as PrismaService,
    );
  });

  it('busca el token por hash, aplica el hash a la contraseña y marca el token como usado', async () => {
    const result = await useCase.execute('token-en-claro', 'NuevaClave123');

    expect(result).toEqual({ ok: true });
    expect(prisma.passwordResetToken.findFirst).toHaveBeenCalledWith({
      where: {
        tokenHash: createHash('sha256').update('token-en-claro').digest('hex'),
        usedAt: null,
        expiresAt: { gt: now },
      },
    });
    expect(hasher.hash).toHaveBeenCalledWith('NuevaClave123');
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { passwordHash: '$argon2id$nuevo', mustChangePassword: false },
    });
    expect(prisma.passwordResetToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', usedAt: null },
      data: { usedAt: now },
    });
    expect(prisma.$transaction).toHaveBeenCalledWith([
      prisma.user.update.mock.results[0]?.value,
      prisma.passwordResetToken.updateMany.mock.results[0]?.value,
    ]);
  });

  it('rechaza un token inválido o expirado sin cambiar la contraseña', async () => {
    prisma.passwordResetToken.findFirst.mockResolvedValue(null);

    const error = await useCase
      .execute('token-expirado', 'NuevaClave123')
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as Error).message).toContain('inválido o ha expirado');
    expect(hasher.hash).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
