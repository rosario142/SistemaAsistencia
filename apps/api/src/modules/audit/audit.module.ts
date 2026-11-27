import { Global, Module } from '@nestjs/common';
import { AUDIT_REPOSITORY } from './domain/ports/audit.repository';
import { PrismaAuditRepository } from './infrastructure/prisma-audit.repository';
import { AuditService } from './application/audit.service';
import { ListAuditUseCase } from './application/list-audit.use-case';
import { AuditController } from './presentation/audit.controller';

/**
 * Módulo de auditoría. Es global para que cualquier módulo de dominio pueda
 * inyectar `AuditService` sin importarlo explícitamente.
 */
@Global()
@Module({
  controllers: [AuditController],
  providers: [
    { provide: AUDIT_REPOSITORY, useClass: PrismaAuditRepository },
    AuditService,
    ListAuditUseCase,
  ],
  exports: [AuditService],
})
export class AuditModule {}
