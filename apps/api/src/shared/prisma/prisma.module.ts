import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { PrismaTransactionRunner } from '../transaction/prisma-transaction-runner';
import { TRANSACTION_RUNNER } from '../transaction/transaction';

/** Módulo global: cualquier módulo puede inyectar `PrismaService` sin importarlo. */
@Global()
@Module({
  providers: [PrismaService, { provide: TRANSACTION_RUNNER, useClass: PrismaTransactionRunner }],
  exports: [PrismaService, TRANSACTION_RUNNER],
})
export class PrismaModule {}
