import type { JustificationRequest } from '@prisma/client';
import {
  NotFoundError,
  ValidationError,
  type Clock,
} from '../../../../shared';
import type { Mailer } from '../../../identity/domain/ports/mailer';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type { AuditService } from '../../../audit/application/audit.service';
import type {
  JustificationRepository,
  JustificationWithAttachments,
} from '../../domain/ports/justification.repository';
import { ReviewJustificationUseCase } from '../review-justification.use-case';

describe('ReviewJustificationUseCase', () => {
  const now = new Date('2026-03-09T14:00:00.000Z');
  const clock: Clock = { now: () => now, today: () => new Date('2026-03-09T00:00:00.000Z') };

  const repository = {
    findJustificationById: jest.fn(),
    reviewJustification: jest.fn(),
    findStudentEmailById: jest.fn(),
  };
  const audit = { record: jest.fn() };
  const mailer = { sendPasswordReset: jest.fn(), sendJustificationDecision: jest.fn() };

  let useCase: ReviewJustificationUseCase;

  const user: AuthUser = {
    id: 'admin-1',
    email: 'admin@sicae.edu',
    firstName: 'Ana',
    lastName: 'Admin',
    roles: ['ADMIN'],
  };

  const pending = {
    id: 'justification-1',
    studentId: 'student-1',
    status: 'PENDING',
    reason: 'Enfermedad',
  } as unknown as JustificationWithAttachments;

  const reviewed = { ...pending, status: 'APPROVED', reviewedAt: now };

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findJustificationById.mockResolvedValue(pending);
    repository.reviewJustification.mockResolvedValue({ before: pending, after: reviewed });
    repository.findStudentEmailById.mockResolvedValue('estudiante@sicae.edu');
    mailer.sendJustificationDecision.mockResolvedValue(undefined);
    useCase = new ReviewJustificationUseCase(
      repository as unknown as JustificationRepository,
      audit as unknown as AuditService,
      mailer as unknown as Mailer,
      clock,
    );
  });

  it('aprueba la justificación, audita before/after y notifica al estudiante', async () => {
    const result = await useCase.execute('justification-1', { decision: 'APPROVED' }, user);

    expect(repository.reviewJustification).toHaveBeenCalledWith({
      id: 'justification-1',
      decision: 'APPROVED',
      comment: undefined,
      reviewedById: 'admin-1',
      reviewedAt: now,
    });
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'REVIEWED_JUSTIFICATION',
        entityType: 'JustificationRequest',
        entityId: 'justification-1',
        userId: 'admin-1',
      }),
    );
    expect(mailer.sendJustificationDecision).toHaveBeenCalledWith({
      to: 'estudiante@sicae.edu',
      decision: 'APPROVED',
      reason: 'Enfermedad',
      comment: undefined,
    });
    expect(result).toBe(reviewed);
  });

  it('rechaza una justificación ya revisada con ValidationError', async () => {
    repository.findJustificationById.mockResolvedValue({
      ...pending,
      status: 'APPROVED',
    } as JustificationRequest);

    await expect(
      useCase.execute('justification-1', { decision: 'REJECTED' }, user),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(repository.reviewJustification).not.toHaveBeenCalled();
    expect(mailer.sendJustificationDecision).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si la justificación no existe', async () => {
    repository.findJustificationById.mockResolvedValue(null);

    await expect(
      useCase.execute('missing', { decision: 'APPROVED' }, user),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('no falla la decisión si el correo no se puede enviar', async () => {
    mailer.sendJustificationDecision.mockRejectedValue(new Error('SMTP caído'));

    await expect(
      useCase.execute('justification-1', { decision: 'APPROVED' }, user),
    ).resolves.toBe(reviewed);
    expect(audit.record).toHaveBeenCalled();
  });

  it('omite el correo si el estudiante no tiene email', async () => {
    repository.findStudentEmailById.mockResolvedValue(null);

    await useCase.execute('justification-1', { decision: 'REJECTED', comment: '  Sin prueba  ' }, user);

    expect(mailer.sendJustificationDecision).not.toHaveBeenCalled();
    expect(repository.reviewJustification).toHaveBeenCalledWith(
      expect.objectContaining({ decision: 'REJECTED', comment: 'Sin prueba' }),
    );
  });
});
