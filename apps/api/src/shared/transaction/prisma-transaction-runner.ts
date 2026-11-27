import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { type TransactionClient, type TransactionRunner } from './transaction';

/** Implementación Prisma del ejecutor de transacciones interactivas. */
@Injectable()
export class PrismaTransactionRunner implements TransactionRunner {
  constructor(private readonly prisma: PrismaService) {}

  run<T>(work: (tx: TransactionClient) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(work);
  }
}
