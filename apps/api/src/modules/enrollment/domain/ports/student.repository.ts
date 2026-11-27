import type { Student } from '@prisma/client';
import type { Page } from '../../../../shared';

/** Token de inyección del repositorio de estudiantes. */
export const STUDENT_REPOSITORY = Symbol('STUDENT_REPOSITORY');

/** Datos necesarios para dar de alta una ficha de estudiante. */
export interface CreateStudentData {
  code: string;
  firstName: string;
  lastName: string;
  email: string;
  careerId?: string;
}

/** Filtros del listado paginado de estudiantes. */
export interface StudentListFilter {
  q?: string;
  careerId?: string;
  /**
   * El esquema no tiene `Student.active`: se interpreta como posesión de al
   * menos una matrícula ACTIVE (true) o ninguna (false).
   */
  active?: boolean;
  page: number;
  pageSize: number;
}

/** Puerto de persistencia de fichas de estudiantes. */
export interface StudentRepository {
  careerExists(id: string): Promise<boolean>;
  findStudentByCode(code: string): Promise<Student | null>;
  findStudentByEmail(email: string): Promise<Student | null>;
  createStudent(data: CreateStudentData): Promise<Student>;
  listStudents(filter: StudentListFilter): Promise<Page<Student>>;
}
