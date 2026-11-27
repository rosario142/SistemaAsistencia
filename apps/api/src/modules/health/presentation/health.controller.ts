import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { PrismaService } from '../../../shared';
import { Public } from '../../identity/presentation/decorators/public.decorator';

/** Respuesta del chequeo de salud: estado del proceso y de la base de datos. */
export interface HealthResponse {
  status: 'ok';
  database: 'ok';
}

/**
 * Endpoint de salud público y excluido del rate limit (RNF-03). Lo usan los
 * healthchecks de Docker Compose y el HEALTHCHECK del Dockerfile de la API.
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @SkipThrottle()
  @Get()
  @ApiOperation({ summary: 'Comprueba que la API y PostgreSQL están disponibles' })
  async check(): Promise<HealthResponse> {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', database: 'ok' };
  }
}
