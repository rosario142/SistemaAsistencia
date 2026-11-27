import type { Prisma } from '@prisma/client';

/** Cliente de una transacción interactiva de Prisma. */
export type TransactionClient = Prisma.TransactionClient;

/** Token de inyección del ejecutor de transacciones. */
export const TRANSACTION_RUNNER = Symbol('TRANSACTION_RUNNER');

/**
 * Abstracción del kernel para ejecutar varias escrituras en una sola
 * transacción. Los casos de uso la usan para que el cambio de estado y su
 * registro de auditoría sean atómicos (RNF-06).
 */
export interface TransactionRunner {
  run<T>(work: (tx: TransactionClient) => Promise<T>): Promise<T>;
}
