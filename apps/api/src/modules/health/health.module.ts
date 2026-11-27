import { Module } from '@nestjs/common';
import { HealthController } from './presentation/health.controller';

/** Módulo de salud operativa (RNF-03). No contiene lógica de negocio. */
@Module({
  controllers: [HealthController],
})
export class HealthModule {}
