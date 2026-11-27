import { Injectable } from '@nestjs/common';
import type { Alert, Prisma } from '@prisma/client';
import { Page, PrismaService } from '../../../shared';
import {
  type AlertListFilter,
  type AlertRepository,
} from '../domain/ports/alert.repository';

/** Implementación Prisma del puerto `AlertRepository`. */
@Injectable()
export class PrismaAlertRepository implements AlertRepository {
  constructor(private readonly prisma: PrismaService) {}

  listAlerts(filter: AlertListFilter): Promise<Page<Alert>> {
    const where: Prisma.AlertWhereInput = {
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.severity ? { severity: filter.severity } : {}),
    };

    return Page.build(
      filter.page,
      filter.pageSize,
      (args) => this.prisma.alert.findMany({ where, orderBy: { createdAt: 'desc' }, ...args }),
      () => this.prisma.alert.count({ where }),
    );
  }

  findAlertById(id: string): Promise<Alert | null> {
    return this.prisma.alert.findUnique({ where: { id } });
  }

  findActiveForStudentPolicy(studentId: string, policyId: string): Promise<Alert | null> {
    // Las resueltas ya no cuentan como duplicado: permiten una nueva alerta.
    return this.prisma.alert.findFirst({
      where: {
        studentId,
        policyId,
        status: { in: ['OPEN', 'ACKNOWLEDGED'] },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  acknowledgeAlert(id: string, acknowledgedAt: Date): Promise<Alert> {
    return this.prisma.alert.update({
      where: { id },
      data: { status: 'ACKNOWLEDGED', acknowledgedAt },
    });
  }

  resolveAlert(id: string, resolvedAt: Date): Promise<Alert> {
    return this.prisma.alert.update({
      where: { id },
      data: { status: 'RESOLVED', resolvedAt },
    });
  }
}
