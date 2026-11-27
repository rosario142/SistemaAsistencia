import type { Enrollment, EnrollmentStatus, Section } from '@prisma/client';
import type { Page } from '../../../../shared';

/** Token de inyección del repositorio de matrículas. */
export const ENROLLMENT_REPOSITORY = Symbol('ENROLLMENT_REPOSITORY');

/** Datos necesarios para matricular a un estudiante en una sección. */
export interface CreateEnrollmentData {
  studentId: string;
  sectionId: string;
}

/** Filtros del listado paginado de matrículas. */
export interface EnrollmentListFilter {
  sectionId?: string;
  studentId?: string;
  status?: EnrollmentStatus;
  page: number;
  pageSize: number;
}

/** Puerto de persistencia de matrículas. */
export interface EnrollmentRepository {
  studentExists(id: string): Promise<boolean>;
  findSection(id: string): Promise<Section | null>;
  findEnrollment(studentId: string, sectionId: string): Promise<Enrollment | null>;
  countActiveBySection(sectionId: string): Promise<number>;
  createEnrollment(data: CreateEnrollmentData): Promise<Enrollment>;
  listEnrollments(filter: EnrollmentListFilter): Promise<Page<Enrollment>>;
}
