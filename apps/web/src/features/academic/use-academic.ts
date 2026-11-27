import { useQuery, useMutation, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/api-client/client';
import { academicApi } from '@/shared/api-client/endpoints';
import type {
  Career,
  Course,
  CreateCareerRequest,
  CreateCourseRequest,
  CreateScheduleRequest,
  CreateSectionRequest,
  CreateTermRequest,
  Page,
  Schedule,
  Section,
  Term,
} from '@/shared/api-client/types';

/** Tamaño de página usado por los catálogos académicos en la UI. */
export const ACADEMIC_PAGE_SIZE = 100;

export const academicKeys = {
  careers: (page: number) => ['academic', 'careers', page] as const,
  terms: (page: number) => ['academic', 'terms', page] as const,
  courses: (page: number) => ['academic', 'courses', page] as const,
  sections: (page: number) => ['academic', 'sections', page] as const,
  schedules: (sectionId: string) => ['academic', 'schedules', sectionId] as const,
};

function listQuery<T>(queryKey: readonly unknown[], queryFn: () => Promise<T>): UseQueryResult<T, ApiError> {
  return useQuery<T, ApiError>({
    queryKey,
    queryFn,
    placeholderData: (previousData) => previousData,
  });
}

export function useCareers(page = 1): UseQueryResult<Page<Career>, ApiError> {
  return listQuery(academicKeys.careers(page), () => academicApi.careers(page, ACADEMIC_PAGE_SIZE));
}

export function useTerms(page = 1): UseQueryResult<Page<Term>, ApiError> {
  return listQuery(academicKeys.terms(page), () => academicApi.terms(page, ACADEMIC_PAGE_SIZE));
}

export function useCourses(page = 1): UseQueryResult<Page<Course>, ApiError> {
  return listQuery(academicKeys.courses(page), () => academicApi.courses(page, ACADEMIC_PAGE_SIZE));
}

export function useSections(page = 1): UseQueryResult<Page<Section>, ApiError> {
  return listQuery(academicKeys.sections(page), () => academicApi.sections(page, ACADEMIC_PAGE_SIZE));
}

export function useSectionSchedules(
  sectionId: string,
  options?: { enabled?: boolean },
): UseQueryResult<Schedule[], ApiError> {
  return useQuery<Schedule[], ApiError>({
    queryKey: academicKeys.schedules(sectionId),
    enabled: (options?.enabled ?? true) && Boolean(sectionId),
    queryFn: () => academicApi.sectionSchedules(sectionId),
    placeholderData: (previousData) => previousData,
  });
}

export function useCreateCareer(): UseMutationResult<Career, ApiError, CreateCareerRequest> {
  return useMutation<Career, ApiError, CreateCareerRequest>({
    mutationFn: academicApi.createCareer,
  });
}

export function useCreateTerm(): UseMutationResult<Term, ApiError, CreateTermRequest> {
  return useMutation<Term, ApiError, CreateTermRequest>({
    mutationFn: academicApi.createTerm,
  });
}

export function useCreateCourse(): UseMutationResult<Course, ApiError, CreateCourseRequest> {
  return useMutation<Course, ApiError, CreateCourseRequest>({
    mutationFn: academicApi.createCourse,
  });
}

export function useCreateSection(): UseMutationResult<Section, ApiError, CreateSectionRequest> {
  return useMutation<Section, ApiError, CreateSectionRequest>({
    mutationFn: academicApi.createSection,
  });
}

export function useCreateSchedule(): UseMutationResult<
  Schedule,
  ApiError,
  { sectionId: string; body: CreateScheduleRequest }
> {
  return useMutation<Schedule, ApiError, { sectionId: string; body: CreateScheduleRequest }>({
    mutationFn: ({ sectionId, body }) => academicApi.createSchedule(sectionId, body),
  });
}
