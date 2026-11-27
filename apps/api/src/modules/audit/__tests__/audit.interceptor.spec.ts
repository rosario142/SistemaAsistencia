import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { firstValueFrom, of } from 'rxjs';
import type { AuditService } from '../application/audit.service';
import { AuditInterceptor } from '../audit.interceptor';

describe('AuditInterceptor', () => {
  const audit = { record: jest.fn() };
  let interceptor: AuditInterceptor;

  function contextFor(request: Record<string, unknown>, type = 'http'): ExecutionContext {
    return {
      getType: () => type,
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
  }

  const next: CallHandler = { handle: () => of({ id: 'created-1' }) };

  beforeEach(() => {
    jest.clearAllMocks();
    interceptor = new AuditInterceptor(audit as unknown as AuditService);
  });

  it('registra las mutaciones HTTP con usuario, IP y user-agent', async () => {
    const request = {
      method: 'PATCH',
      originalUrl: '/api/v1/students/student-1?x=1',
      url: '/api/v1/students/student-1',
      body: { firstName: 'Elena' },
      ip: '10.0.0.1',
      headers: { 'user-agent': 'jest-agent' },
      user: { id: 'admin-1' },
    };

    await firstValueFrom(interceptor.intercept(contextFor(request), next));

    expect(audit.record).toHaveBeenCalledWith({
      action: 'UPDATED',
      entityType: 'Student',
      entityId: 'created-1',
      after: { firstName: 'Elena' },
      userId: 'admin-1',
      ipAddress: '10.0.0.1',
      userAgent: 'jest-agent',
    });
  });

  it('no registra consultas GET', async () => {
    await firstValueFrom(
      interceptor.intercept(
        contextFor({ method: 'GET', originalUrl: '/api/v1/users', body: {}, headers: {} }),
        next,
      ),
    );
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('omite las rutas que ya auditan desde su caso de uso', async () => {
    for (const originalUrl of [
      '/api/v1/attendance/record-1',
      '/api/v1/justifications/j-1/review',
    ]) {
      await firstValueFrom(
        interceptor.intercept(
          contextFor({ method: 'PATCH', originalUrl, body: {}, headers: {} }),
          next,
        ),
      );
    }
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('elimina contraseñas y tokens del body auditado', async () => {
    const request = {
      method: 'POST',
      originalUrl: '/api/v1/auth/login',
      body: { email: 'a@b.com', password: 'super-secreto', accessToken: 'token' },
      headers: {},
      user: { id: 'user-1' },
    };

    await firstValueFrom(interceptor.intercept(contextFor(request), next));

    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'LOGIN',
        entityType: 'User',
        after: { email: 'a@b.com' },
      }),
    );
  });

  it('ignora contextos que no son HTTP', async () => {
    await firstValueFrom(interceptor.intercept(contextFor({}, 'ws'), next));
    expect(audit.record).not.toHaveBeenCalled();
  });
});
