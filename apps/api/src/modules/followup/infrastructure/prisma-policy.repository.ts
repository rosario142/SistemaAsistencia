import { Injectable } from '@nestjs/common';
import type { AttendancePolicy, Prisma } from '@prisma/client';
import { Page, PrismaService } from '../../../shared';
import {
  type CreatePolicyData,
  type PolicyListFilter,
  type PolicyRepository,
} from '../domain/ports/policy.repository';

/** Implementación Prisma del puerto `PolicyRepository`. */
@Injectable()
export class PrismaPolicyRepository implements PolicyRepository {
  constructor(private readonly prisma: PrismaService) {}

  async careerExists(id: string): Promise<boolean> {
    const count = await this.prisma.career.count({ where: { id } });
    return count > 0;
  }

  /** Una política global y otra de carrera pueden compartir nombre. */
  findByName(name: string, careerId: string | null = null): Promise<AttendancePolicy | null> {
    return this.prisma.attendancePolicy.findFirst({ where: { name, careerId } });
  }

  createPolicy(data: CreatePolicyData): Promise<AttendancePolicy> {
    return this.prisma.attendancePolicy.create({
      data: {
        name: data.name,
        maxAbsences: data.maxAbsences,
        absencePercentageThreshold: data.absencePercentageThreshold,
        toleranceMinutes: data.toleranceMinutes,
        careerId: data.careerId ?? null,
        active: data.active ?? true,
      },
    });
  }

  listPolicies(filter: PolicyListFilter): Promise<Page<AttendancePolicy>> {
    const where: Prisma.AttendancePolicyWhereInput = {
      ...(filter.active !== undefined ? { active: filter.active } : {}),
      ...(filter.careerId ? { careerId: filter.careerId } : {}),
    };

    return Page.build(
      filter.page,
      filter.pageSize,
      (args) => this.prisma.attendancePolicy.findMany({ where, orderBy: { createdAt: 'desc' }, ...args }),
      () => this.prisma.attendancePolicy.count({ where }),
    );
  }

  listApplicablePolicies(careerId: string | null): Promise<AttendancePolicy[]> {
    return this.prisma.attendancePolicy.findMany({
      where: {
        active: true,
        // Siempre globales; además, las propias de la carrera del estudiante.
        OR: [{ careerId: null }, ...(careerId ? [{ careerId }] : [])],
      },
      orderBy: [{ careerId: 'desc' }, { createdAt: 'desc' }],
    });
  }
}
