import { useState, type FormEvent } from 'react';
import { ApiError } from '@/shared/api-client/client';
import type { EnrollmentStatus, ListEnrollmentsParams, ListStudentsParams } from '@/shared/api-client/types';
import { Badge, enrollmentBadge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Input } from '@/shared/ui/Input';
import { Pagination } from '@/shared/ui/Pagination';
import { Select } from '@/shared/ui/Select';
import { SpinnerOverlay } from '@/shared/ui/Spinner';
import { Table } from '@/shared/ui/Table';
import { formatDate } from '@/shared/utils/format-date';
import { useCareers, useSections } from '@/features/academic/use-academic';
import {
  useCreateEnrollment,
  useCreateStudent,
  useEnrollments,
  useStudents,
} from './use-enrollment';

type Tab = 'students' | 'enrollments';

const PAGE_SIZE = 10;

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Activa' },
  { value: 'INACTIVE', label: 'Inactiva' },
  { value: 'COMPLETED', label: 'Completada' },
  { value: 'CANCELLED', label: 'Cancelada' },
];

export function EnrollmentPage() {
  const [tab, setTab] = useState<Tab>('students');
  const [studentPage, setStudentPage] = useState(1);
  const [enrollmentPage, setEnrollmentPage] = useState(1);
  const [studentQuery, setStudentQuery] = useState('');
  const [careerFilter, setCareerFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [enrollmentStudentFilter, setEnrollmentStudentFilter] = useState('');
  const [enrollmentStatus, setEnrollmentStatus] = useState<EnrollmentStatus | ''>('');
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [studentForm, setStudentForm] = useState({
    code: '',
    firstName: '',
    lastName: '',
    email: '',
    careerId: '',
  });
  const [enrollmentForm, setEnrollmentForm] = useState({ studentId: '', sectionId: '' });

  const careersQuery = useCareers();
  const sectionsQuery = useSections();

  const studentsParams: ListStudentsParams = {
    page: studentPage,
    pageSize: PAGE_SIZE,
    q: studentQuery || undefined,
    careerId: careerFilter || undefined,
  };
  const enrollmentsParams: ListEnrollmentsParams = {
    page: enrollmentPage,
    pageSize: PAGE_SIZE,
    sectionId: sectionFilter || undefined,
    studentId: enrollmentStudentFilter || undefined,
    status: enrollmentStatus || undefined,
  };

  const studentsQuery = useStudents(studentsParams);
  const enrollmentsQuery = useEnrollments(enrollmentsParams);
  const createStudent = useCreateStudent();
  const createEnrollment = useCreateEnrollment();

  const careerOptions = careersQuery.data?.items.map((career) => ({ value: career.id, label: career.name })) ?? [];
  const sectionOptions = sectionsQuery.data?.items.map((section) => ({ value: section.id, label: section.name })) ?? [];
  const studentOptions = studentsQuery.data?.items.map((student) => ({
    value: student.id,
    label: `${student.code} — ${student.firstName} ${student.lastName}`,
  })) ?? [];

  const careerName = (id: string | null) =>
    id ? careersQuery.data?.items.find((career) => career.id === id)?.name ?? id : '—';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFeedback(null);
    try {
      if (tab === 'students') {
        await createStudent.mutateAsync({
          code: studentForm.code.trim(),
          firstName: studentForm.firstName.trim(),
          lastName: studentForm.lastName.trim(),
          email: studentForm.email.trim(),
          careerId: studentForm.careerId || undefined,
        });
        setStudentForm({ code: '', firstName: '', lastName: '', email: '', careerId: '' });
        studentsQuery.refetch();
        setFeedback({ kind: 'success', text: 'Estudiante creado correctamente.' });
      } else {
        await createEnrollment.mutateAsync(enrollmentForm);
        setEnrollmentForm((form) => ({ ...form, studentId: '' }));
        enrollmentsQuery.refetch();
        setFeedback({ kind: 'success', text: 'Matrícula creada correctamente.' });
      }
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'No se pudo guardar el registro.');
    }
  }

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Matrícula</h1>
          <p className="muted">Gestiona estudiantes y su inscripción en secciones.</p>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="Secciones de matrícula">
        <button type="button" role="tab" aria-selected={tab === 'students'} className={`tab ${tab === 'students' ? 'tab--active' : ''}`} onClick={() => { setTab('students'); setFormError(null); setFeedback(null); }}>
          Estudiantes
        </button>
        <button type="button" role="tab" aria-selected={tab === 'enrollments'} className={`tab ${tab === 'enrollments' ? 'tab--active' : ''}`} onClick={() => { setTab('enrollments'); setFormError(null); setFeedback(null); }}>
          Matrículas
        </button>
      </div>

      {feedback ? (
        <div className={`alert alert--${feedback.kind}`} role={feedback.kind === 'error' ? 'alert' : 'status'}>
          {feedback.text}
        </div>
      ) : null}

      {tab === 'students' ? (
        <>
          <Card title="Nuevo estudiante">
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-row">
                <Input label="Código" value={studentForm.code} onChange={(e) => setStudentForm((f) => ({ ...f, code: e.target.value }))} required />
                <Input label="Nombre" value={studentForm.firstName} onChange={(e) => setStudentForm((f) => ({ ...f, firstName: e.target.value }))} required />
                <Input label="Apellido" value={studentForm.lastName} onChange={(e) => setStudentForm((f) => ({ ...f, lastName: e.target.value }))} required />
                <Input label="Email" type="email" value={studentForm.email} onChange={(e) => setStudentForm((f) => ({ ...f, email: e.target.value }))} required />
                <Select label="Carrera (opcional)" options={careerOptions} placeholder="Sin carrera" value={studentForm.careerId} onChange={(e) => setStudentForm((f) => ({ ...f, careerId: e.target.value }))} />
              </div>
              {formError ? <div className="alert alert--error" role="alert">{formError}</div> : null}
              <div className="btn-row btn-row--footer">
                <Button type="submit" loading={createStudent.isPending}>Crear estudiante</Button>
              </div>
            </form>
          </Card>

          <Card title="Filtros">
            <div className="toolbar">
              <Input label="Buscar" placeholder="Código, nombre o email" value={studentQuery} onChange={(e) => { setStudentQuery(e.target.value); setStudentPage(1); }} />
              <Select label="Carrera" options={careerOptions} placeholder="Todas" value={careerFilter} onChange={(e) => { setCareerFilter(e.target.value); setStudentPage(1); }} />
            </div>
          </Card>

          <Card title="Estudiantes" flush>
            {studentsQuery.isLoading ? <SpinnerOverlay /> : null}
            {studentsQuery.isError ? (
              <div className="alert alert--error" role="alert">No se pudieron cargar los estudiantes.</div>
            ) : (
              <>
                <Table
                  columns={[
                    { key: 'code', header: 'Código', width: '120px', render: (row) => row.code },
                    { key: 'name', header: 'Nombre', render: (row) => `${row.firstName} ${row.lastName}` },
                    { key: 'email', header: 'Email', render: (row) => row.email },
                    { key: 'career', header: 'Carrera', render: (row) => careerName(row.careerId) },
                  ]}
                  rows={studentsQuery.data?.items ?? []}
                  rowKey={(row) => row.id}
                />
                <Pagination page={studentPage} pageSize={PAGE_SIZE} total={studentsQuery.data?.total} totalPages={studentsQuery.data?.totalPages} onPageChange={setStudentPage} />
              </>
            )}
          </Card>
        </>
      ) : null}

      {tab === 'enrollments' ? (
        <>
          <Card title="Nueva matrícula">
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-row">
                <Select label="Estudiante" options={studentOptions} placeholder="Selecciona un estudiante" value={enrollmentForm.studentId} onChange={(e) => setEnrollmentForm((f) => ({ ...f, studentId: e.target.value }))} required />
                <Select label="Sección" options={sectionOptions} placeholder="Selecciona una sección" value={enrollmentForm.sectionId} onChange={(e) => setEnrollmentForm((f) => ({ ...f, sectionId: e.target.value }))} required />
              </div>
              {formError ? <div className="alert alert--error" role="alert">{formError}</div> : null}
              <div className="btn-row btn-row--footer">
                <Button type="submit" loading={createEnrollment.isPending}>Matricular</Button>
              </div>
            </form>
          </Card>

          <Card title="Filtros">
            <div className="toolbar">
              <Select label="Sección" options={sectionOptions} placeholder="Todas" value={sectionFilter} onChange={(e) => { setSectionFilter(e.target.value); setEnrollmentPage(1); }} />
              <Select label="Estudiante" options={studentOptions} placeholder="Todos" value={enrollmentStudentFilter} data-testid="enrollment-filter-student" onChange={(e) => { setEnrollmentStudentFilter(e.target.value); setEnrollmentPage(1); }} />
              <Select label="Estado" options={STATUS_OPTIONS} placeholder="Todos" value={enrollmentStatus} onChange={(e) => { setEnrollmentStatus(e.target.value as EnrollmentStatus | ''); setEnrollmentPage(1); }} />
            </div>
          </Card>

          <Card title="Matrículas" flush>
            {enrollmentsQuery.isLoading ? <SpinnerOverlay /> : null}
            {enrollmentsQuery.isError ? (
              <div className="alert alert--error" role="alert">No se pudieron cargar las matrículas.</div>
            ) : (
              <>
                <Table
                  columns={[
                    {
                      key: 'student',
                      header: 'Estudiante',
                      render: (row) => row.student
                        ? `${row.student.firstName} ${row.student.lastName}`
                        : row.studentId,
                    },
                    { key: 'section', header: 'Sección (ID)', render: (row) => row.sectionId },
                    { key: 'status', header: 'Estado', render: (row) => <Badge {...enrollmentBadge(row.status)} /> },
                    { key: 'date', header: 'Fecha', render: (row) => formatDate(row.enrolledAt) },
                  ]}
                  rows={enrollmentsQuery.data?.items ?? []}
                  rowKey={(row) => row.id}
                />
                <Pagination page={enrollmentPage} pageSize={PAGE_SIZE} total={enrollmentsQuery.data?.total} totalPages={enrollmentsQuery.data?.totalPages} onPageChange={setEnrollmentPage} />
              </>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
