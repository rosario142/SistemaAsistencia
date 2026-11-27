import type { Student } from '@prisma/client';
import { ForbiddenError, NotFoundError } from '../../../../shared';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  AttachmentForDownload,
  JustificationRepository,
} from '../../domain/ports/justification.repository';
import { DownloadAttachmentUseCase } from '../download-attachment.use-case';

describe('DownloadAttachmentUseCase', () => {
  const repository = { findAttachmentForDownload: jest.fn(), findStudentByEmail: jest.fn() };

  let useCase: DownloadAttachmentUseCase;

  const studentUser: AuthUser = {
    id: 'user-student',
    email: 'estudiante@sicae.edu',
    firstName: 'Elena',
    lastName: 'Pérez',
    roles: ['ESTUDIANTE'],
  };
  const adminUser: AuthUser = {
    ...studentUser,
    id: 'admin-1',
    email: 'admin@sicae.edu',
    roles: ['ADMIN'],
  };

  // El caso de uso sólo resuelve y autoriza los metadatos; la entrega del archivo
  // se delega al controlador, que hace `res.sendFile(attachment.filePath)`.
  const attachment = {
    id: 'attachment-1',
    fileName: 'justificante.pdf',
    filePath: '/uploads/abc-justificante.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1024,
    request: { studentId: 'student-1' },
  } as unknown as AttachmentForDownload;

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findAttachmentForDownload.mockResolvedValue(attachment);
    repository.findStudentByEmail.mockResolvedValue({ id: 'student-1' } as unknown as Student);
    useCase = new DownloadAttachmentUseCase(repository as unknown as JustificationRepository);
  });

  it('entrega al dueño los metadatos necesarios para servir el archivo', async () => {
    const result = await useCase.execute('attachment-1', studentUser);

    expect(repository.findAttachmentForDownload).toHaveBeenCalledWith('attachment-1');
    expect(repository.findStudentByEmail).toHaveBeenCalledWith('estudiante@sicae.edu');
    expect(result).toBe(attachment);
    expect(result.filePath).toBe('/uploads/abc-justificante.pdf');
    expect(result.mimeType).toBe('application/pdf');
    expect(result.fileName).toBe('justificante.pdf');
  });

  it('permite la descarga a un directivo sin resolver el estudiante por email', async () => {
    const result = await useCase.execute('attachment-1', adminUser);

    expect(result).toBe(attachment);
    expect(repository.findStudentByEmail).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si el adjunto no existe', async () => {
    repository.findAttachmentForDownload.mockResolvedValue(null);

    const error = await useCase
      .execute('missing', studentUser)
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(NotFoundError);
    expect((error as Error).message).toContain('missing');
    expect(repository.findStudentByEmail).not.toHaveBeenCalled();
  });

  it('impide descargar un adjunto de otra justificación', async () => {
    repository.findStudentByEmail.mockResolvedValue({ id: 'student-otro' } as unknown as Student);

    await expect(useCase.execute('attachment-1', studentUser)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });
});
