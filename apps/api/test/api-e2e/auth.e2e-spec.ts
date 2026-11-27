import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { AllExceptionsFilter } from '../../src/shared/errors/all-exceptions.filter';

/**
 * E2E de la API: requiere PostgreSQL con el seed aplicado y `RUN_API_E2E=true`.
 * El pipeline de CI mantiene este job comentado hasta tener la BD de test.
 */
const describeE2e = process.env.RUN_API_E2E === 'true' ? describe : describe.skip;

describeE2e('API SICAE (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('POST /api/v1/auth/login devuelve un token para el admin del seed', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@sicae.edu', password: 'Password123!' })
      .expect(200);

    expect(response.body.accessToken).toEqual(expect.any(String));
    expect(response.body.user.roles).toContain('ADMIN');
  });
});
