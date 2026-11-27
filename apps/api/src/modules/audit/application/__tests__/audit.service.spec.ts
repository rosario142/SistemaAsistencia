import type { AuditRecord, AuditRepository } from '../../domain/ports/audit.repository';
import { AuditService } from '../audit.service';

describe('AuditService', () => {
  const repository = { record: jest.fn(), list: jest.fn() };
  let service: AuditService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuditService(repository as unknown as AuditRepository);
  });

  it('delega el registro con todos los campos', async () => {
    const entry: AuditRecord = {
      action: 'CORRECTED_ATTENDANCE',
      entityType: 'AttendanceRecord',
      entityId: 'record-1',
      before: { status: 'ABSENT' },
      after: { status: 'PRESENT' },
      userId: 'admin-1',
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    };

    await service.record(entry);

    expect(repository.record).toHaveBeenCalledWith(entry);
  });

  it('no propaga errores de persistencia (degradación elegante)', async () => {
    repository.record.mockRejectedValue(new Error('DB no disponible'));

    await expect(service.record({ action: 'CREATED', entityType: 'User' })).resolves.toBeUndefined();
  });
});
