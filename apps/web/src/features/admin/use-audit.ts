import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/api-client/client';
import { auditApi } from '@/shared/api-client/endpoints';
import type { AuditLog, ListAuditParams, Page } from '@/shared/api-client/types';

export const auditKeys = {
  list: (params: ListAuditParams) => ['audit', 'list', params] as const,
};

export function useAudit(
  params: ListAuditParams,
  options?: { enabled?: boolean },
): UseQueryResult<Page<AuditLog>, ApiError> {
  return useQuery<Page<AuditLog>, ApiError>({
    queryKey: auditKeys.list(params),
    enabled: options?.enabled ?? true,
    queryFn: () => auditApi.list(params),
    placeholderData: (previousData) => previousData,
  });
}
