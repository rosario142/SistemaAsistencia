import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/shared/ui/Card';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';
import { Table, type Column } from '@/shared/ui/Table';
import { Pagination } from '@/shared/ui/Pagination';
import { Badge, attendanceBadge, sessionBadge } from '@/shared/ui/Badge';
import { SpinnerOverlay } from '@/shared/ui/Spinner';
import { ApiError } from '@/shared/api-client/client';
import type {
  AttendanceRecord,
  AttendanceStatus,
  ClassSession,
  ClassSessionStatus,
} from '@/shared/api-client/types';
import { formatDate, formatDateTime } from '@/shared/utils/format-date';
import { useAttendance, useSessions, useStudentsLookup } from './use-attendance';

const PAGE_SIZE = 10;

type Tab = 'sessions' | 'records';

const STATUS_OPTIONS: Array<{ value: ClassSessionStatus; label: string }> = [
  { value: 'SCHEDULED', label: 'Programadas' },
  { value: 'IN_PROGRESS', label: 'En curso' },
  { value: 'CLOSED', label: 'Cerradas' },
  { value: 'CANCELLED', label: 'Canceladas' },
];

const ATTENDANCE_STATUS_OPTIONS: Array<{ value: AttendanceStatus; label: string }> = [
  { value: 'PRESENT', label: 'Presente' },
  { value: 'ABSENT', label: 'Ausente' },
  { value: 'LATE', label: 'Tardanza' },
  { value: 'JUSTIFIED', label: 'Justificado' },
  { value: 'EXCUSED', label: 'Dispensado' },
];

/** Listado de sesiones y consulta filtrada de registros de asistencia (RF-AT-03). */
export function SessionsPage() {
  const [tab, setTab] = useState<Tab>('sessions');

  const [page, setPage] = useState(1);
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<ClassSessionStatus | ''>('');

  const [recordPage, setRecordPage] = useState(1);
  const [recordSessionId, setRecordSessionId] = useState('');
  const [recordStudentId, setRecordStudentId] = useState('');
  const [recordStatus, setRecordStatus] = useState<AttendanceStatus | ''>('');

  const params = {
    page,
    pageSize: PAGE_SIZE,
    ...(date ? { date } : {}),
    ...(status ? { status } : {}),
  };
  const sessionsQuery = useSessions(params, { keepPrevious: true });

  // Opciones de los filtros de registros; se cargan sólo al abrir esa pestaña.
  const allSessionsQuery = useSessions(
    { page: 1, pageSize: 100 },
    { enabled: tab === 'records' },
  );
  const studentsQuery = useStudentsLookup(tab === 'records');
  const recordParams = {
    page: recordPage,
    pageSize: PAGE_SIZE,
    ...(recordSessionId ? { sessionId: recordSessionId } : {}),
    ...(recordStudentId ? { studentId: recordStudentId } : {}),
    ...(recordStatus ? { status: recordStatus } : {}),
  };
  const recordsQuery = useAttendance(recordParams, tab === 'records');

  useEffect(() => {
    setPage(1);
  }, [date, status]);

  useEffect(() => {
    setRecordPage(1);
  }, [recordSessionId, recordStudentId, recordStatus]);

  const columns: Array<Column<ClassSession>> = [
    {
      key: 'date',
      header: 'Fecha',
      width: '130px',
      render: (session) => formatDate(session.date),
    },
    {
      key: 'course',
      header: 'Curso',
      render: (session) => session.section?.course?.name ?? '—',
    },
    {
      key: 'section',
      header: 'Sección',
      render: (session) => session.section?.name ?? '—',
    },
    {
      key: 'topic',
      header: 'Tema',
      render: (session) => session.topic || <span className="muted">Sin tema asignado</span>,
    },
    {
      key: 'status',
      header: 'Estado',
      width: '130px',
      render: (session) => <Badge {...sessionBadge(session.status)} />,
    },
    {
      key: 'actions',
      header: 'Acciones',
      width: '170px',
      align: 'right',
      render: (session) => (
        <Link
          className="btn btn--secondary btn--sm"
          to={`/attendance/session/${session.id}`}
          state={{ session }}
          data-testid="session-open"
        >
          Abrir marcado
        </Link>
      ),
    },
  ];

  const sessionOptions =
    allSessionsQuery.data?.items.map((session) => ({
      value: session.id,
      label: `${formatDate(session.date)} — ${session.section?.course?.name ?? session.id}`,
    })) ?? [];
  const studentOptions =
    studentsQuery.data?.items.map((student) => ({
      value: student.id,
      label: `${student.code} — ${student.firstName} ${student.lastName}`,
    })) ?? [];

  const recordColumns: Array<Column<AttendanceRecord>> = [
    {
      key: 'student',
      header: 'Estudiante',
      width: '220px',
      render: (record) => <code>{record.studentId}</code>,
    },
    {
      key: 'date',
      header: 'Marcado',
      width: '170px',
      render: (record) => formatDateTime(record.markedAt),
    },
    {
      key: 'status',
      header: 'Estado',
      width: '140px',
      render: (record) => <Badge {...attendanceBadge(record.status)} />,
    },
    {
      key: 'source',
      header: 'Origen',
      width: '110px',
      render: (record) => record.source,
    },
    {
      key: 'session',
      header: 'Sesión',
      render: (record) => <code>{record.sessionId}</code>,
    },
  ];

  const hasRecordFilter = Boolean(recordSessionId || recordStudentId || recordStatus);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Asistencia</h1>
          <p className="muted">
            Consulta las sesiones programadas, accede al marcado y filtra los registros.
          </p>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="Secciones de asistencia">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sessions'}
          className={`tab ${tab === 'sessions' ? 'tab--active' : ''}`}
          onClick={() => setTab('sessions')}
        >
          Sesiones
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'records'}
          className={`tab ${tab === 'records' ? 'tab--active' : ''}`}
          onClick={() => setTab('records')}
        >
          Registros
        </button>
      </div>

      {tab === 'sessions' ? (
        <>
          <Card title="Filtros">
            <div className="toolbar">
              <Input
                label="Fecha"
                type="date"
                value={date}
                data-testid="sessions-filter-date"
                onChange={(event) => setDate(event.target.value)}
              />
              <Select
                label="Estado"
                placeholder="Todos los estados"
                value={status}
                options={STATUS_OPTIONS}
                data-testid="sessions-filter-status"
                onChange={(event) => setStatus(event.target.value as ClassSessionStatus | '')}
              />
              {date || status ? (
                <button
                  type="button"
                  className="btn btn--ghost toolbar__clear"
                  onClick={() => {
                    setDate('');
                    setStatus('');
                  }}
                >
                  Limpiar filtros
                </button>
              ) : null}
            </div>
          </Card>

          <Card title="Listado" flush>
            {sessionsQuery.isFetching && sessionsQuery.isLoading ? <SpinnerOverlay /> : null}

            {sessionsQuery.isError ? (
              <div className="alert alert--error" role="alert">
                {sessionsQuery.error instanceof ApiError
                  ? sessionsQuery.error.message
                  : 'No se pudieron cargar las sesiones.'}
              </div>
            ) : (
              <>
                <Table
                  columns={columns}
                  rows={sessionsQuery.data?.items ?? []}
                  rowKey={(session) => session.id}
                  emptyMessage="No hay sesiones que coincidan con los filtros."
                  caption="Sesiones de clase"
                />
                <Pagination
                  page={sessionsQuery.data?.page ?? page}
                  pageSize={PAGE_SIZE}
                  total={sessionsQuery.data?.total}
                  totalPages={sessionsQuery.data?.totalPages}
                  onPageChange={setPage}
                />
              </>
            )}
          </Card>
        </>
      ) : null}

      {tab === 'records' ? (
        <>
          <Card title="Filtros de registros">
            <div className="toolbar">
              <Select
                label="Sesión"
                placeholder="Todas las sesiones"
                value={recordSessionId}
                options={sessionOptions}
                data-testid="attendance-filter-session"
                onChange={(event) => setRecordSessionId(event.target.value)}
              />
              <Select
                label="Estudiante"
                placeholder="Todos los estudiantes"
                value={recordStudentId}
                options={studentOptions}
                data-testid="attendance-filter-student"
                onChange={(event) => setRecordStudentId(event.target.value)}
              />
              <Select
                label="Estado"
                placeholder="Todos los estados"
                value={recordStatus}
                options={ATTENDANCE_STATUS_OPTIONS}
                data-testid="attendance-filter-status"
                onChange={(event) => setRecordStatus(event.target.value as AttendanceStatus | '')}
              />
            </div>
            {!hasRecordFilter ? (
              <p className="muted">Selecciona al menos un filtro para consultar registros.</p>
            ) : null}
          </Card>

          <Card title="Registros de asistencia" flush>
            {recordsQuery.isFetching && recordsQuery.isLoading ? <SpinnerOverlay /> : null}
            {recordsQuery.isError ? (
              <div className="alert alert--error" role="alert">
                {recordsQuery.error instanceof ApiError
                  ? recordsQuery.error.message
                  : 'No se pudieron cargar los registros.'}
              </div>
            ) : (
              <>
                <Table
                  columns={recordColumns}
                  rows={recordsQuery.data?.items ?? []}
                  rowKey={(record) => record.id}
                  emptyMessage={hasRecordFilter ? 'No hay registros que coincidan.' : 'Aplica un filtro para buscar.'}
                  caption="Registros de asistencia"
                />
                {hasRecordFilter ? (
                  <Pagination
                    page={recordsQuery.data?.page ?? recordPage}
                    pageSize={PAGE_SIZE}
                    total={recordsQuery.data?.total}
                    totalPages={recordsQuery.data?.totalPages}
                    onPageChange={setRecordPage}
                  />
                ) : null}
              </>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
