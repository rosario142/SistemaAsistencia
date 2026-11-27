import { Module } from '@nestjs/common';
import { AttendanceSummaryUseCase } from './application/attendance-summary.use-case';
import { BulkMarkUseCase } from './application/bulk-mark.use-case';
import { CorrectAttendanceUseCase } from './application/correct-attendance.use-case';
import { ListAttendanceUseCase } from './application/list-attendance.use-case';
import { MarkAttendanceUseCase } from './application/mark-attendance.use-case';
import { ATTENDANCE_REPOSITORY } from './domain/ports/attendance.repository';
import { PrismaAttendanceRepository } from './infrastructure/prisma-attendance.repository';
import { AttendanceController } from './presentation/attendance.controller';

/**
 * Módulo de asistencia: marcado individual y masivo, consulta paginada,
 * corrección con auditoría y resumen por estudiante.
 * `PrismaModule`, `SharedModule` y `AuditModule` son globales.
 */
@Module({
  controllers: [AttendanceController],
  providers: [
    { provide: ATTENDANCE_REPOSITORY, useClass: PrismaAttendanceRepository },
    MarkAttendanceUseCase,
    BulkMarkUseCase,
    ListAttendanceUseCase,
    CorrectAttendanceUseCase,
    AttendanceSummaryUseCase,
  ],
})
export class AttendanceModule {}
