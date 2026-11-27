import { createHash } from 'node:crypto';
import type { ConfigService } from '@nestjs/config';
import { type Clock, type PrismaService } from '../../../../shared';
import type { Mailer } from '../../domain/ports/mailer';
import type { UserRepository } from '../../domain/ports/user.repository';
import { ForgotPasswordUseCase } from '../forgot-password.use-case';

describe('ForgotPasswordUseCase', () => {
  const now = new Date('2026-03-09T14:00:00.000Z');
  const clock: Clock = { now: () => now, today: () => new Date('2026-03-09T00:00:00.000Z') };

  const users = { findByEmail: jest.fn() };
  const mailer = { sendPasswordReset: jest.fn(), sendJustificationDecision: jest.fn() };
  const prisma = {
    passwordResetToken: { create: jest.fn(), updateMany: jest.fn() },
    $transaction: jest.fn(),
  };
  const config = { get: jest.fn() };

  let useCase: ForgotPasswordUseCase;

  const user = {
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
    users.findByEmail.mockResolvedValue(user);
    mailer.sendPasswordReset.mockResolvedValue(undefined);
    prisma.passwordResetToken.create.mockResolvedValue({ id: 'token-1' });
    prisma.passwordResetToken.updateMany.mockResolvedValue({ count: 0 });
    prisma.$transaction.mockResolvedValue([]);
    config.get.mockReturnValue('https://sicae.example.edu');
    useCase = new ForgotPasswordUseCase(
      users as unknown as UserRepository,
      mailer as unknown as Mailer,
      clock,
      prisma as unknown as PrismaService,
      config as unknown as ConfigService,
    );
  });

  it('revoca los enlaces anteriores y persiste sólo el hash del nuevo token', async () => {
    const result = await useCase.execute('  ANA@SICAE.EDU  ');

    expect(result).toEqual({ ok: true });
    expect(users.findByEmail).toHaveBeenCalledWith('ana@sicae.edu');
    expect(mailer.sendPasswordReset).toHaveBeenCalledTimes(1);

    const [to, resetUrl] = mailer.sendPasswordReset.mock.calls[0] as [string, string];
    expect(to).toBe('ana@sicae.edu');
    expect(resetUrl).toMatch(
      /^https:\/\/sicae\.example\.edu\/reset-password\?token=[0-9a-f]{64}$/,
    );

    const token = new URL(resetUrl).searchParams.get('token') ?? '';
    expect(prisma.passwordResetToken.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        tokenHash: createHash('sha256').update(token).digest('hex'),
        expiresAt: new Date(now.getTime() + 30 * 60_000),
      },
    });
    expect(prisma.passwordResetToken.updateMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', usedAt: null },
      data: { usedAt: now },
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it('usa el origen por defecto si no hay configuración de webOrigin', async () => {
    config.get.mockReturnValue(undefined);

    await useCase.execute('ana@sicae.edu');

    const [, resetUrl] = mailer.sendPasswordReset.mock.calls[0] as [string, string];
    expect(resetUrl).toMatch(/^http:\/\/localhost:5173\/reset-password\?token=/);
  });

  it('responde igual y no filtra información si el email no existe', async () => {
    users.findByEmail.mockResolvedValue(null);

    const result = await useCase.execute('desconocido@sicae.edu');

    expect(result).toEqual({ ok: true });
    expect(prisma.passwordResetToken.create).not.toHaveBeenCalled();
    expect(mailer.sendPasswordReset).not.toHaveBeenCalled();
  });
});
