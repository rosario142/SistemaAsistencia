import type { Student } from '@prisma/client';
import { ConflictError, ForbiddenError, ValidationError, type Clock } from '../../../../shared';
import type { AuthUser } from '../../../identity/presentation/types/auth-user.type';
import type {
  AttendanceRecordForSubmission,
  JustificationRepository,
  UploadedFile,
} from '../../domain/ports/justification.repository';
import type { FileStorageService } from '../../infrastructure/file-storage.service';
import { SubmitJustificationUseCase } from '../submit-justification.use-case';

describe('SubmitJustificationUseCase', () => {
  const now = new Date('2026-03-09T14:00:00.000Z');
  const clock: Clock = { now: () => now, today: () => new Date('2026-03-09T00:00:00.000Z') };

  const repository = {
    findAttendanceRecordForSubmission: jest.fn(),
    findStudentByEmail: jest.fn(),
    findJustificationByAttendanceRecordId: jest.fn(),
    createJustification: jest.fn(),
  };
  const storage = { storeMany: jest.fn(), remove: jest.fn() };

  let useCase: SubmitJustificationUseCase;

  const studentUser: AuthUser = {
    id: 'user-student',
    email: 'estudiante@sicae.edu',
    firstName: 'Elena',
    lastName: 'Pérez',
    roles: ['ESTUDIANTE'],
  };
  const adminUser: AuthUser = { ...studentUser, id: 'admin-1', email: 'admin@sicae.edu', roles: ['ADMIN'] };

  const absentRecord = {
    id: 'record-1',
    studentId: 'student-1',
    status: 'ABSENT',
  } as unknown as AttendanceRecordForSubmission;

  const file: UploadedFile = {
    originalname: 'justificante.pdf',
    mimetype: 'application/pdf',
    size: 1024,
    buffer: Buffer.from('pdf'),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    repository.findAttendanceRecordForSubmission.mockResolvedValue(absentRecord);
    repository.findStudentByEmail.mockResolvedValue({ id: 'student-1' } as Student);
    repository.findJustificationByAttendanceRecordId.mockResolvedValue(null);
    repository.createJustification.mockImplementation(async (data) => data as never);
    storage.storeMany.mockResolvedValue([{ filePath: '/uploads/a.pdf', originalName: 'a.pdf' }]);
    useCase = new SubmitJustificationUseCase(
      repository as unknown as JustificationRepository,
      storage as unknown as FileStorageService,
      clock,
    );
  });

  it('guarda la justificación con su adjunto y la fecha del reloj', async () => {
    const result = await useCase.execute(
      { attendanceRecordId: 'record-1', reason: '  Motivo médico  ', files: [file] },
      studentUser,
    );

    expect(storage.storeMany).toHaveBeenCalledWith([file]);
    expect(repository.createJustification).toHaveBeenCalledWith({
      attendanceRecordId: 'record-1',
      studentId: 'student-1',
      reason: 'Motivo médico',
      submittedAt: now,
      attachments: [{ filePath: '/uploads/a.pdf', originalName: 'a.pdf', uploadedAt: now }],
    });
    expect(result.reason).toBe('Motivo médico');
  });

  it('rechaza un registro que no esté ABSENT', async () => {
    repository.findAttendanceRecordForSubmission.mockResolvedValue({
      ...absentRecord,
      status: 'PRESENT',
    });

    await expect(
      useCase.execute({ attendanceRecordId: 'record-1', reason: 'Motivo', files: [] }, studentUser),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(storage.storeMany).not.toHaveBeenCalled();
  });

  it('impide que un estudiante justifique un registro ajeno', async () => {
    repository.findStudentByEmail.mockResolvedValue({ id: 'otro-student' } as Student);

    await expect(
      useCase.execute({ attendanceRecordId: 'record-1', reason: 'Motivo', files: [] }, studentUser),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('permite a un directivo justificar sin ser el dueño', async () => {
    await expect(
      useCase.execute({ attendanceRecordId: 'record-1', reason: 'Motivo', files: [] }, adminUser),
    ).resolves.toBeDefined();
    expect(repository.findStudentByEmail).not.toHaveBeenCalled();
  });

  it('rechaza duplicados y tipos MIME no admitidos', async () => {
    repository.findJustificationByAttendanceRecordId.mockResolvedValue({ id: 'old' });
    await expect(
      useCase.execute({ attendanceRecordId: 'record-1', reason: 'Motivo', files: [] }, adminUser),
    ).rejects.toBeInstanceOf(ConflictError);

    repository.findJustificationByAttendanceRecordId.mockResolvedValue(null);
    await expect(
      useCase.execute(
        { attendanceRecordId: 'record-1', reason: 'Motivo', files: [{ ...file, mimetype: 'image/gif' }] },
        adminUser,
      ),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(storage.storeMany).not.toHaveBeenCalled();
  });

  it('rechaza más de 3 adjuntos', async () => {
    const files: UploadedFile[] = Array.from({ length: 4 }, () => ({ ...file }));

    await expect(
      useCase.execute({ attendanceRecordId: 'record-1', reason: 'Motivo', files }, adminUser),
    ).rejects.toThrow('Máximo 3 adjuntos');
    expect(storage.storeMany).not.toHaveBeenCalled();
  });

  it('rechaza un total superior a 20 MB aunque cada archivo sea menor', async () => {
    const large = { ...file, size: 11 * 1024 * 1024 };

    await expect(
      useCase.execute(
        { attendanceRecordId: 'record-1', reason: 'Motivo', files: [large, { ...large }] },
        adminUser,
      ),
    ).rejects.toThrow('20 MB');
    expect(storage.storeMany).not.toHaveBeenCalled();
  });

  it('limpia los archivos si falla la persistencia', async () => {
    repository.createJustification.mockRejectedValue(new Error('DB caída'));

    await expect(
      useCase.execute({ attendanceRecordId: 'record-1', reason: 'Motivo', files: [file] }, adminUser),
    ).rejects.toThrow('DB caída');
    expect(storage.remove).toHaveBeenCalledWith('/uploads/a.pdf');
  });
});
