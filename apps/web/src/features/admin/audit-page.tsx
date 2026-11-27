import { useState, type FormEvent } from 'react';
import { ApiError } from '@/shared/api-client/client';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Input } from '@/shared/ui/Input';
import { Pagination } from '@/shared/ui/Pagination';
import { SpinnerOverlay } from '@/shared/ui/Spinner';
import { Table } from '@/shared/ui/Table';
import { formatDateTime } from '@/shared/utils/format-date';
import { useAudit } from './use-audit';

const PAGE_SIZE = 10;

function preview(value: unknown): string {
  if (value === null || value === undefined) return '—';
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text.length > 160 ? `${text.slice(0, 157)}…` : text;
}

export function AuditPage() {
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState('');
  const [userId, setUserId] = useState('');
  const [draftEntity, setDraftEntity] = useState('');
  const [draftUser, setDraftUser] = useState('');

  const query = useAudit({
    page,
    pageSize: PAGE_SIZE,
    entityType: entityType || undefined,
    userId: userId || undefined,
  });

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setEntityType(draftEntity.trim());
    setUserId(draftUser.trim());
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Auditoría</h1>
          <p className="muted">Consulta las operaciones sensibles registradas por el sistema.</p>
        </div>
      </header>

      <Card title="Filtros">
        <form className="form" onSubmit={applyFilters}>
          <div className="form-row">
            <Input label="Tipo de entidad" placeholder="Ej. User" value={draftEntity} onChange={(e) => setDraftEntity(e.target.value)} />
            <Input label="ID de usuario" value={draftUser} onChange={(e) => setDraftUser(e.target.value)} />
          </div>
          <div className="btn-row">
            <Button type="submit" variant="secondary">Aplicar filtros</Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setDraftEntity('');
                setDraftUser('');
                setEntityType('');
                setUserId('');
                setPage(1);
              }}
            >
              Limpiar
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Registros de auditoría" flush>
        {query.isLoading ? <SpinnerOverlay /> : null}
        {query.isError ? (
          <div className="alert alert--error" role="alert">
            {query.error instanceof ApiError ? query.error.message : 'No se pudieron cargar los registros.'}
          </div>
        ) : (
          <>
            <Table
              columns={[
                { key: 'date', header: 'Fecha', width: '150px', render: (row) => formatDateTime(row.createdAt) },
                { key: 'action', header: 'Acción', width: '110px', render: (row) => row.action },
                { key: 'entity', header: 'Entidad', render: (row) => `${row.entityType}${row.entityId ? ` · ${row.entityId}` : ''}` },
                { key: 'user', header: 'Usuario (ID)', render: (row) => row.userId ?? '—' },
                { key: 'before', header: 'Antes', render: (row) => preview(row.before) },
                { key: 'after', header: 'Después', render: (row) => preview(row.after) },
                { key: 'ip', header: 'IP', render: (row) => row.ipAddress ?? '—' },
              ]}
              rows={query.data?.items ?? []}
              rowKey={(row) => row.id}
              emptyMessage="No hay registros de auditoría."
            />
            <Pagination page={page} pageSize={PAGE_SIZE} total={query.data?.total} totalPages={query.data?.totalPages} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
