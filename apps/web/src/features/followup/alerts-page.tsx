import { useState } from 'react';
import { ApiError } from '@/shared/api-client/client';
import type { AlertSeverity, AlertStatus } from '@/shared/api-client/types';
import { alertBadge, Badge, severityBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Pagination } from '@/shared/ui/Pagination';
import { Select } from '@/shared/ui/Select';
import { SpinnerOverlay } from '@/shared/ui/Spinner';
import { Table } from '@/shared/ui/Table';
import { formatDateTime } from '@/shared/utils/format-date';
import {
  useAcknowledgeAlert,
  useAlerts,
  useResolveAlert,
  useRiskAssessments,
  useRunRiskAssessments,
} from './use-followup';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'OPEN', label: 'Abierta' },
  { value: 'ACKNOWLEDGED', label: 'Reconocida' },
  { value: 'RESOLVED', label: 'Resuelta' },
];

const SEVERITY_OPTIONS = [
  { value: 'LOW', label: 'Baja' },
  { value: 'MEDIUM', label: 'Media' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'CRITICAL', label: 'Crítica' },
];

export function AlertsPage() {
  const [alertPage, setAlertPage] = useState(1);
  const [assessmentPage, setAssessmentPage] = useState(1);
  const [status, setStatus] = useState<AlertStatus | ''>('');
  const [severity, setSeverity] = useState<AlertSeverity | ''>('');
  const [level, setLevel] = useState<AlertSeverity | ''>('');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const alertsQuery = useAlerts({
    page: alertPage,
    pageSize: PAGE_SIZE,
    status: status || undefined,
    severity: severity || undefined,
  });
  const assessmentsQuery = useRiskAssessments({
    page: assessmentPage,
    pageSize: PAGE_SIZE,
    level: level || undefined,
  });
  const acknowledge = useAcknowledgeAlert();
  const resolve = useResolveAlert();
  const run = useRunRiskAssessments();

  async function changeAlert(id: string, action: 'ack' | 'resolve') {
    setFeedback(null);
    try {
      if (action === 'ack') await acknowledge.mutateAsync(id);
      else await resolve.mutateAsync(id);
      alertsQuery.refetch();
      setFeedback({ kind: 'success', text: action === 'ack' ? 'Alerta reconocida.' : 'Alerta resuelta.' });
    } catch (cause) {
      setFeedback({
        kind: 'error',
        text: cause instanceof ApiError ? cause.message : 'No se pudo actualizar la alerta.',
      });
    }
  }

  async function runAssessment() {
    setFeedback(null);
    try {
      const result = await run.mutateAsync(undefined);
      alertsQuery.refetch();
      assessmentsQuery.refetch();
      setFeedback({
        kind: 'success',
        text: `Evaluados ${result.evaluated} estudiantes; ${result.alertsCreated} alertas creadas.`,
      });
    } catch (cause) {
      setFeedback({
        kind: 'error',
        text: cause instanceof ApiError ? cause.message : 'No se pudo ejecutar la evaluación.',
      });
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Alertas y seguimiento</h1>
          <p className="muted">Supervisa alertas de inasistencia y evaluaciones de riesgo.</p>
        </div>
        <Button variant="primary" loading={run.isPending} onClick={runAssessment}>
          Evaluar riesgo
        </Button>
      </header>

      {feedback ? (
        <div className={`alert alert--${feedback.kind}`} role={feedback.kind === 'error' ? 'alert' : 'status'}>
          {feedback.text}
        </div>
      ) : null}

      <Card title="Alertas" flush>
        <div className="toolbar" style={{ padding: '16px 20px 0' }}>
          <Select label="Estado" options={STATUS_OPTIONS} placeholder="Todas" value={status} onChange={(e) => { setStatus(e.target.value as AlertStatus | ''); setAlertPage(1); }} />
          <Select label="Severidad" options={SEVERITY_OPTIONS} placeholder="Todas" value={severity} onChange={(e) => { setSeverity(e.target.value as AlertSeverity | ''); setAlertPage(1); }} />
        </div>
        {alertsQuery.isLoading ? <SpinnerOverlay /> : null}
        {alertsQuery.isError ? (
          <div className="alert alert--error" role="alert">No se pudieron cargar las alertas.</div>
        ) : (
          <>
            <Table
              columns={[
                { key: 'type', header: 'Tipo', render: (row) => row.type },
                { key: 'severity', header: 'Severidad', render: (row) => <Badge {...severityBadge(row.severity)} /> },
                { key: 'status', header: 'Estado', render: (row) => <Badge {...alertBadge(row.status)} /> },
                { key: 'message', header: 'Mensaje', render: (row) => row.message },
                { key: 'student', header: 'Estudiante (ID)', render: (row) => row.studentId ?? '—' },
                { key: 'date', header: 'Creada', render: (row) => formatDateTime(row.createdAt) },
                {
                  key: 'actions',
                  header: 'Acciones',
                  align: 'right',
                  render: (row) => (
                    <div className="btn-row">
                      {row.status === 'OPEN' ? (
                        <Button variant="secondary" className="btn--sm" loading={acknowledge.isPending} onClick={() => changeAlert(row.id, 'ack')}>
                          Reconocer
                        </Button>
                      ) : null}
                      {row.status !== 'RESOLVED' ? (
                        <Button variant="ghost" className="btn--sm" loading={resolve.isPending} onClick={() => changeAlert(row.id, 'resolve')}>
                          Resolver
                        </Button>
                      ) : null}
                    </div>
                  ),
                },
              ]}
              rows={alertsQuery.data?.items ?? []}
              rowKey={(row) => row.id}
              emptyMessage="No hay alertas que coincidan con los filtros."
            />
            <Pagination page={alertPage} pageSize={PAGE_SIZE} total={alertsQuery.data?.total} totalPages={alertsQuery.data?.totalPages} onPageChange={setAlertPage} />
          </>
        )}
      </Card>

      <Card title="Evaluaciones de riesgo" flush>
        <div className="toolbar" style={{ padding: '16px 20px 0' }}>
          <Select label="Nivel" options={SEVERITY_OPTIONS} placeholder="Todos" value={level} onChange={(e) => { setLevel(e.target.value as AlertSeverity | ''); setAssessmentPage(1); }} />
        </div>
        {assessmentsQuery.isLoading ? <SpinnerOverlay /> : null}
        <Table
          columns={[
            { key: 'date', header: 'Evaluada', render: (row) => formatDateTime(row.evaluatedAt) },
            { key: 'student', header: 'Estudiante (ID)', render: (row) => row.studentId },
            { key: 'sessions', header: 'Sesiones', align: 'center', render: (row) => row.totalSessions },
            { key: 'absences', header: 'Faltas', align: 'center', render: (row) => row.absences },
            { key: 'justified', header: 'Justificadas', align: 'center', render: (row) => row.justifiedAbsences },
            { key: 'rate', header: 'Tasa', align: 'center', render: (row) => `${row.absencesRate.toFixed(1)} %` },
            { key: 'score', header: 'Puntaje', align: 'center', render: (row) => row.riskScore },
            { key: 'level', header: 'Nivel', render: (row) => <Badge {...severityBadge(row.level)} /> },
          ]}
          rows={assessmentsQuery.data?.items ?? []}
          rowKey={(row) => row.id}
          emptyMessage="Aún no hay evaluaciones de riesgo."
        />
        <Pagination page={assessmentPage} pageSize={PAGE_SIZE} total={assessmentsQuery.data?.total} totalPages={assessmentsQuery.data?.totalPages} onPageChange={setAssessmentPage} />
      </Card>
    </div>
  );
}
