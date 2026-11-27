import { PrismaClient } from '@prisma/client';

/**
 * Prueba de integración mínima contra PostgreSQL.
 * Se ejecuta sólo si hay una BD configurada (README: `DATABASE_URL_TEST`).
 */
const url = process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL;
const describeIntegration = url ? describe : describe.skip;

describeIntegration('Integración con PostgreSQL', () => {
  const prisma = new PrismaClient(url ? { datasources: { db: { url } } } : undefined);

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('conecta y lee el catálogo de roles sembrado', async () => {
    await prisma.$queryRaw`SELECT 1`;
    expect(await prisma.role.count()).toBeGreaterThanOrEqual(4);
  });
});
