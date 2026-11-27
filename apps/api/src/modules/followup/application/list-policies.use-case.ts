import { Inject, Injectable } from '@nestjs/common';
import type { AttendancePolicy } from '@prisma/client';
import type { Page } from '../../../shared';
import {
  POLICY_REPOSITORY,
  type PolicyListFilter,
  type PolicyRepository,
} from '../domain/ports/policy.repository';

/** Listado paginado de políticas de asistencia. */
@Injectable()
export class ListPoliciesUseCase {
  constructor(@Inject(POLICY_REPOSITORY) private readonly policies: PolicyRepository) {}

  execute(filter: PolicyListFilter): Promise<Page<AttendancePolicy>> {
    return this.policies.listPolicies(filter);
  }
}
