import { useQuery, useMutation, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/api-client/client';
import { followupApi } from '@/shared/api-client/endpoints';
import type {
  Alert,
  ListAlertsParams,
  ListRiskAssessmentsParams,
  Page,
  RiskAssessment,
  RunRiskAssessmentsResponse,
} from '@/shared/api-client/types';

export const followupKeys = {
  alerts: (params: ListAlertsParams) => ['followup', 'alerts', params] as const,
  assessments: (params: ListRiskAssessmentsParams) => ['followup', 'assessments', params] as const,
};

export function useAlerts(
  params: ListAlertsParams,
  options?: { enabled?: boolean },
): UseQueryResult<Page<Alert>, ApiError> {
  return useQuery<Page<Alert>, ApiError>({
    queryKey: followupKeys.alerts(params),
    enabled: options?.enabled ?? true,
    queryFn: () => followupApi.listAlerts(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useRiskAssessments(
  params: ListRiskAssessmentsParams,
  options?: { enabled?: boolean },
): UseQueryResult<Page<RiskAssessment>, ApiError> {
  return useQuery<Page<RiskAssessment>, ApiError>({
    queryKey: followupKeys.assessments(params),
    enabled: options?.enabled ?? true,
    queryFn: () => followupApi.listRiskAssessments(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useAcknowledgeAlert(): UseMutationResult<Alert, ApiError, string> {
  return useMutation<Alert, ApiError, string>({
    mutationFn: followupApi.acknowledgeAlert,
  });
}

export function useResolveAlert(): UseMutationResult<Alert, ApiError, string> {
  return useMutation<Alert, ApiError, string>({
    mutationFn: followupApi.resolveAlert,
  });
}

export function useRunRiskAssessments(): UseMutationResult<
  RunRiskAssessmentsResponse,
  ApiError,
  string[] | undefined
> {
  return useMutation<RunRiskAssessmentsResponse, ApiError, string[] | undefined>({
    mutationFn: followupApi.runRiskAssessments,
  });
}
