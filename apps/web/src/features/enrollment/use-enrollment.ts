import { useQuery, useMutation, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/api-client/client';
import { academicApi } from '@/shared/api-client/endpoints';
import type {
  Enrollment,
  ListEnrollmentsParams,
  ListStudentsParams,
  Page,
  Student,
} from '@/shared/api-client/types';

export type CreateStudentRequest = {
  code: string;
  firstName: string;
  lastName: string;
  email: string;
  careerId?: string;
};

export type CreateEnrollmentRequest = {
  studentId: string;
  sectionId: string;
};

export const enrollmentKeys = {
  students: (params: ListStudentsParams) => ['enrollment', 'students', params] as const,
  enrollments: (params: ListEnrollmentsParams) => ['enrollment', 'enrollments', params] as const,
};

export function useStudents(
  params: ListStudentsParams,
  options?: { enabled?: boolean },
): UseQueryResult<Page<Student>, ApiError> {
  return useQuery<Page<Student>, ApiError>({
    queryKey: enrollmentKeys.students(params),
    enabled: options?.enabled ?? true,
    queryFn: () => academicApi.listStudents(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useEnrollments(
  params: ListEnrollmentsParams,
  options?: { enabled?: boolean },
): UseQueryResult<Page<Enrollment>, ApiError> {
  return useQuery<Page<Enrollment>, ApiError>({
    queryKey: enrollmentKeys.enrollments(params),
    enabled: options?.enabled ?? true,
    queryFn: () => academicApi.listEnrollments(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useCreateStudent(): UseMutationResult<Student, ApiError, CreateStudentRequest> {
  return useMutation<Student, ApiError, CreateStudentRequest>({
    mutationFn: academicApi.createStudent,
  });
}

export function useCreateEnrollment(): UseMutationResult<
  Enrollment,
  ApiError,
  CreateEnrollmentRequest
> {
  return useMutation<Enrollment, ApiError, CreateEnrollmentRequest>({
    mutationFn: academicApi.createEnrollment,
  });
}
