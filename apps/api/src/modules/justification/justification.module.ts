import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { DownloadAttachmentUseCase } from './application/download-attachment.use-case';
import { GetJustificationUseCase } from './application/get-justification.use-case';
import { ListJustificationsUseCase } from './application/list-justifications.use-case';
import { ReviewJustificationUseCase } from './application/review-justification.use-case';
import { SubmitJustificationUseCase } from './application/submit-justification.use-case';
import { JUSTIFICATION_REPOSITORY } from './domain/ports/justification.repository';
import { FileStorageService } from './infrastructure/file-storage.service';
import { PrismaJustificationRepository } from './infrastructure/prisma-justification.repository';
import { JustificationsController } from './presentation/justifications.controller';

/**
 * Módulo de justificaciones de inasistencias. `PrismaModule`, `SharedModule`,
 * `ConfigModule` y `AuditModule` son globales, así que no se importan aquí.
 * `IdentityModule` aporta el puerto `MAILER` para RF-JU-05.
 */
@Module({
  imports: [IdentityModule],
  controllers: [JustificationsController],
  providers: [
    { provide: JUSTIFICATION_REPOSITORY, useClass: PrismaJustificationRepository },
    FileStorageService,
    SubmitJustificationUseCase,
    ListJustificationsUseCase,
    GetJustificationUseCase,
    ReviewJustificationUseCase,
    DownloadAttachmentUseCase,
  ],
})
export class JustificationModule {}
