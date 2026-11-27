import { Inject, Injectable } from '@nestjs/common';
import type { AttendancePolicy } from '@prisma/client';
import { ConflictError, NotFoundError, ValidationError } from '../../../shared';
import {
  POLICY_REPOSITORY,
  type CreatePolicyData,
  type PolicyRepository,
} from '../domain/ports/policy.repository';

/** Alta de políticas de asistencia (globales o por carrera). */
@Injectable()
export class CreatePolicyUseCase {
  constructor(@Inject(POLICY_REPOSITORY) private readonly policies: PolicyRepository) {}

  async execute(dto: CreatePolicyData): Promise<AttendancePolicy> {
    const name = dto.name.trim();
    const careerId = dto.careerId?.trim() || undefined;

    if (
      !Number.isFinite(dto.maxAbsences) ||
      dto.maxAbsences < 0 ||
      !Number.isFinite(dto.absencePercentageThreshold) ||
      dto.absencePercentageThreshold < 0 ||
      dto.absencePercentageThreshold > 100 ||
      !Number.isFinite(dto.toleranceMinutes) ||
      dto.toleranceMinutes < 0
    ) {
      throw new ValidationError('Los umbrales de la política deben ser válidos (porcentaje 0-100)');
    }

    if (careerId && !(await this.policies.careerExists(careerId))) {
      throw new NotFoundError('Carrera', careerId);
    }

    const existing = await this.policies.findByName(name, careerId ?? null);
    if (existing) {
      throw new ConflictError(
        `Ya existe una política con el nombre '${name}' ${
          careerId ? 'para la carrera indicada' : 'en el ámbito global'
        }`,
      );
    }

    return this.policies.createPolicy({
      ...dto,
      name,
      careerId,
      active: dto.active ?? true,
    });
  }
}
