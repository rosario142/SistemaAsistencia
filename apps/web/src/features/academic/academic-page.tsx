import { useState, type FormEvent } from 'react';
import { ApiError } from '@/shared/api-client/client';
import type { Career, Course, Schedule, Section, Term } from '@/shared/api-client/types';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Input } from '@/shared/ui/Input';
import { Pagination } from '@/shared/ui/Pagination';
import { Select } from '@/shared/ui/Select';
import { SpinnerOverlay } from '@/shared/ui/Spinner';
import { Table, type Column } from '@/shared/ui/Table';
import { formatDate, formatTime } from '@/shared/utils/format-date';
import {
  ACADEMIC_PAGE_SIZE,
  useCareers,
  useCourses,
  useCreateCareer,
  useCreateCourse,
  useCreateSchedule,
  useCreateSection,
  useCreateTerm,
  useSectionSchedules,
  useSections,
  useTerms,
} from './use-academic';

type Tab = 'careers' | 'terms' | 'courses' | 'sections' | 'schedules';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'careers', label: 'Carreras' },
  { id: 'terms', label: 'Períodos' },
  { id: 'courses', label: 'Cursos' },
  { id: 'sections', label: 'Secciones' },
  { id: 'schedules', label: 'Horarios' },
];

const WEEK_DAYS = [
  { value: '0', label: 'Domingo' },
  { value: '1', label: 'Lunes' },
  { value: '2', label: 'Martes' },
  { value: '3', label: 'Miércoles' },
  { value: '4', label: 'Jueves' },
  { value: '5', label: 'Viernes' },
  { value: '6', label: 'Sábado' },
];

export function AcademicPage() {
  const [tab, setTab] = useState<Tab>('careers');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [careerForm, setCareerForm] = useState({ code: '', name: '', degree: '' });
  const [termForm, setTermForm] = useState({ careerId: '', name: '', startDate: '', endDate: '' });
  const [courseForm, setCourseForm] = useState({ careerId: '', code: '', name: '', credits: 5, semester: 1 });
  const [sectionForm, setSectionForm] = useState({ courseId: '', termId: '', name: '', teacherId: '', capacity: 30 });
  const [scheduleForm, setScheduleForm] = useState({
    sectionId: '',
    dayOfWeek: '1',
    startTime: '08:00',
    endTime: '10:00',
    room: '',
  });

  const careersQuery = useCareers(page);
  const termsQuery = useTerms(page);
  const coursesQuery = useCourses(page);
  const sectionsQuery = useSections(page);
  const schedulesQuery = useSectionSchedules(scheduleForm.sectionId, { enabled: tab === 'schedules' });

  const createCareer = useCreateCareer();
  const createTerm = useCreateTerm();
  const createCourse = useCreateCourse();
  const createSection = useCreateSection();
  const createSchedule = useCreateSchedule();

  const careerOptions = careersQuery.data?.items.map((career) => ({ value: career.id, label: career.name })) ?? [];
  const courseOptions = coursesQuery.data?.items.map((course) => ({
    value: course.id,
    label: `${course.code} — ${course.name}`,
  })) ?? [];
  const termOptions = termsQuery.data?.items.map((term) => ({ value: term.id, label: term.name })) ?? [];
  const sectionOptions = sectionsQuery.data?.items.map((section) => ({
    value: section.id,
    label: section.name,
  })) ?? [];

  const pending =
    createCareer.isPending || createTerm.isPending || createCourse.isPending ||
    createSection.isPending || createSchedule.isPending;

  const careerName = (id: string) => careersQuery.data?.items.find((item) => item.id === id)?.name ?? id;
  const termName = (id: string) => termsQuery.data?.items.find((item) => item.id === id)?.name ?? id;
  const courseName = (id: string | undefined) => {
    if (!id) return '—';
    return coursesQuery.data?.items.find((item) => item.id === id)?.name ?? id;
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFeedback(null);
    try {
      if (tab === 'careers') {
        await createCareer.mutateAsync({
          code: careerForm.code.trim(),
          name: careerForm.name.trim(),
          degree: careerForm.degree.trim() || undefined,
        });
        setCareerForm({ code: '', name: '', degree: '' });
        careersQuery.refetch();
        setFeedback({ kind: 'success', text: 'Carrera creada correctamente.' });
      } else if (tab === 'terms') {
        await createTerm.mutateAsync(termForm);
        setTermForm({ careerId: '', name: '', startDate: '', endDate: '' });
        termsQuery.refetch();
        setFeedback({ kind: 'success', text: 'Período creado correctamente.' });
      } else if (tab === 'courses') {
        await createCourse.mutateAsync({
          ...courseForm,
          credits: Number(courseForm.credits),
          semester: Number(courseForm.semester),
        });
        setCourseForm((form) => ({ ...form, code: '', name: '' }));
        coursesQuery.refetch();
        setFeedback({ kind: 'success', text: 'Curso creado correctamente.' });
      } else if (tab === 'sections') {
        await createSection.mutateAsync({
          courseId: sectionForm.courseId,
          termId: sectionForm.termId,
          name: sectionForm.name.trim(),
          capacity: Number(sectionForm.capacity),
          teacherId: sectionForm.teacherId.trim() || undefined,
        });
        setSectionForm((form) => ({ ...form, name: '', teacherId: '' }));
        sectionsQuery.refetch();
        setFeedback({ kind: 'success', text: 'Sección creada correctamente.' });
      } else {
        await createSchedule.mutateAsync({
          sectionId: scheduleForm.sectionId,
          body: {
            dayOfWeek: Number(scheduleForm.dayOfWeek),
            startTime: scheduleForm.startTime,
            endTime: scheduleForm.endTime,
            room: scheduleForm.room.trim() || undefined,
          },
        });
        setScheduleForm((form) => ({ ...form, room: '' }));
        schedulesQuery.refetch();
        setFeedback({ kind: 'success', text: 'Horario agregado correctamente.' });
      }
    } catch (cause) {
      setFormError(cause instanceof ApiError ? cause.message : 'No se pudo guardar el registro.');
    }
  }

  const careerColumns: Column<Career>[] = [
    { key: 'code', header: 'Código', width: '120px', render: (row) => row.code },
    { key: 'name', header: 'Carrera', render: (row) => row.name },
    { key: 'degree', header: 'Grado', render: (row) => row.degree ?? '—' },
    {
      key: 'active',
      header: 'Estado',
      align: 'center',
      render: (row) => <Badge variant={row.active ? 'success' : 'neutral'}>{row.active ? 'Activa' : 'Inactiva'}</Badge>,
    },
  ];

  const termColumns: Column<Term>[] = [
    { key: 'name', header: 'Período', render: (row) => row.name },
    { key: 'career', header: 'Carrera', render: (row) => careerName(row.careerId) },
    { key: 'start', header: 'Inicio', render: (row) => formatDate(row.startDate) },
    { key: 'end', header: 'Fin', render: (row) => formatDate(row.endDate) },
    {
      key: 'current',
      header: 'Actual',
      align: 'center',
      render: (row) => <Badge variant={row.isCurrent ? 'success' : 'neutral'}>{row.isCurrent ? 'Sí' : 'No'}</Badge>,
    },
  ];

  const courseColumns: Column<Course>[] = [
    { key: 'code', header: 'Código', width: '120px', render: (row) => row.code },
    { key: 'name', header: 'Curso', render: (row) => row.name },
    { key: 'career', header: 'Carrera', render: (row) => careerName(row.careerId) },
    { key: 'credits', header: 'Créditos', align: 'center', render: (row) => row.credits },
    { key: 'semester', header: 'Semestre', align: 'center', render: (row) => row.semester },
  ];

  const sectionColumns: Column<Section>[] = [
    { key: 'name', header: 'Sección', render: (row) => row.name },
    { key: 'course', header: 'Curso', render: (row) => courseName(row.course?.id ?? undefined) },
    { key: 'term', header: 'Período', render: (row) => termName(row.termId) },
    { key: 'teacher', header: 'Docente (ID)', render: (row) => row.teacherId ?? '—' },
    { key: 'capacity', header: 'Cupo', align: 'center', render: (row) => row.capacity },
  ];

  const scheduleColumns: Column<Schedule>[] = [
    {
      key: 'day',
      header: 'Día',
      render: (row) => WEEK_DAYS[row.dayOfWeek]?.label ?? String(row.dayOfWeek),
    },
    {
      key: 'time',
      header: 'Horario',
      render: (row) => `${formatTime(row.startTime)} – ${formatTime(row.endTime)}`,
    },
    { key: 'room', header: 'Aula', render: (row) => row.room ?? '—' },
  ];

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1 className="page-title">Gestión académica</h1>
          <p className="muted">Administra carreras, períodos, cursos, secciones y horarios.</p>
        </div>
      </header>

      <div className="tabs" role="tablist" aria-label="Secciones académicas">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            className={`tab ${tab === item.id ? 'tab--active' : ''}`}
            onClick={() => {
              setTab(item.id);
              setPage(1);
              setFormError(null);
              setFeedback(null);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {feedback ? (
        <div className={`alert alert--${feedback.kind}`} role={feedback.kind === 'error' ? 'alert' : 'status'}>
          {feedback.text}
        </div>
      ) : null}

      {tab === 'careers' ? (
        <>
          <Card title="Nueva carrera">
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-row">
                <Input label="Código" value={careerForm.code} onChange={(e) => setCareerForm((f) => ({ ...f, code: e.target.value }))} required />
                <Input label="Nombre" value={careerForm.name} onChange={(e) => setCareerForm((f) => ({ ...f, name: e.target.value }))} required />
                <Input label="Grado (opcional)" value={careerForm.degree} onChange={(e) => setCareerForm((f) => ({ ...f, degree: e.target.value }))} />
              </div>
              {formError ? <div className="alert alert--error" role="alert">{formError}</div> : null}
              <div className="btn-row btn-row--footer">
                <Button type="submit" loading={pending}>Crear carrera</Button>
              </div>
            </form>
          </Card>
          <Card title="Carreras registradas" flush>
            {careersQuery.isLoading ? <SpinnerOverlay /> : null}
            {careersQuery.isError ? (
              <div className="alert alert--error" role="alert">No se pudieron cargar las carreras.</div>
            ) : (
              <>
                <Table columns={careerColumns} rows={careersQuery.data?.items ?? []} rowKey={(row) => row.id} />
                <Pagination page={page} pageSize={ACADEMIC_PAGE_SIZE} total={careersQuery.data?.total} totalPages={careersQuery.data?.totalPages} onPageChange={setPage} />
              </>
            )}
          </Card>
        </>
      ) : null}

      {tab === 'terms' ? (
        <>
          <Card title="Nuevo período">
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-row">
                <Select label="Carrera" options={careerOptions} placeholder="Selecciona una carrera" value={termForm.careerId} onChange={(e) => setTermForm((f) => ({ ...f, careerId: e.target.value }))} required />
                <Input label="Nombre" placeholder="Ej. 2026-I" value={termForm.name} onChange={(e) => setTermForm((f) => ({ ...f, name: e.target.value }))} required />
                <Input label="Inicio" type="date" value={termForm.startDate} onChange={(e) => setTermForm((f) => ({ ...f, startDate: e.target.value }))} required />
                <Input label="Fin" type="date" value={termForm.endDate} onChange={(e) => setTermForm((f) => ({ ...f, endDate: e.target.value }))} required />
              </div>
              {formError ? <div className="alert alert--error" role="alert">{formError}</div> : null}
              <div className="btn-row btn-row--footer">
                <Button type="submit" loading={pending}>Crear período</Button>
              </div>
            </form>
          </Card>
          <Card title="Períodos registrados" flush>
            {termsQuery.isLoading ? <SpinnerOverlay /> : null}
            <Table columns={termColumns} rows={termsQuery.data?.items ?? []} rowKey={(row) => row.id} />
            <Pagination page={page} pageSize={ACADEMIC_PAGE_SIZE} total={termsQuery.data?.total} totalPages={termsQuery.data?.totalPages} onPageChange={setPage} />
          </Card>
        </>
      ) : null}

      {tab === 'courses' ? (
        <>
          <Card title="Nuevo curso">
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-row">
                <Select label="Carrera" options={careerOptions} placeholder="Selecciona una carrera" value={courseForm.careerId} onChange={(e) => setCourseForm((f) => ({ ...f, careerId: e.target.value }))} required />
                <Input label="Código" value={courseForm.code} onChange={(e) => setCourseForm((f) => ({ ...f, code: e.target.value }))} required />
                <Input label="Nombre" value={courseForm.name} onChange={(e) => setCourseForm((f) => ({ ...f, name: e.target.value }))} required />
                <Input label="Créditos" type="number" min={1} value={courseForm.credits} onChange={(e) => setCourseForm((f) => ({ ...f, credits: Number(e.target.value) }))} required />
                <Input label="Semestre" type="number" min={1} value={courseForm.semester} onChange={(e) => setCourseForm((f) => ({ ...f, semester: Number(e.target.value) }))} required />
              </div>
              {formError ? <div className="alert alert--error" role="alert">{formError}</div> : null}
              <div className="btn-row btn-row--footer">
                <Button type="submit" loading={pending}>Crear curso</Button>
              </div>
            </form>
          </Card>
          <Card title="Cursos registrados" flush>
            {coursesQuery.isLoading ? <SpinnerOverlay /> : null}
            <Table columns={courseColumns} rows={coursesQuery.data?.items ?? []} rowKey={(row) => row.id} />
            <Pagination page={page} pageSize={ACADEMIC_PAGE_SIZE} total={coursesQuery.data?.total} totalPages={coursesQuery.data?.totalPages} onPageChange={setPage} />
          </Card>
        </>
      ) : null}

      {tab === 'sections' ? (
        <>
          <Card title="Nueva sección">
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-row">
                <Select label="Curso" options={courseOptions} placeholder="Selecciona un curso" value={sectionForm.courseId} onChange={(e) => setSectionForm((f) => ({ ...f, courseId: e.target.value }))} required />
                <Select label="Período" options={termOptions} placeholder="Selecciona un período" value={sectionForm.termId} onChange={(e) => setSectionForm((f) => ({ ...f, termId: e.target.value }))} required />
                <Input label="Nombre" placeholder="Ej. A" value={sectionForm.name} onChange={(e) => setSectionForm((f) => ({ ...f, name: e.target.value }))} required />
                <Input label="Docente (ID, opcional)" value={sectionForm.teacherId} onChange={(e) => setSectionForm((f) => ({ ...f, teacherId: e.target.value }))} />
                <Input label="Cupo" type="number" min={1} value={sectionForm.capacity} onChange={(e) => setSectionForm((f) => ({ ...f, capacity: Number(e.target.value) }))} required />
              </div>
              {formError ? <div className="alert alert--error" role="alert">{formError}</div> : null}
              <div className="btn-row btn-row--footer">
                <Button type="submit" loading={pending}>Crear sección</Button>
              </div>
            </form>
          </Card>
          <Card title="Secciones registradas" flush>
            {sectionsQuery.isLoading ? <SpinnerOverlay /> : null}
            <Table columns={sectionColumns} rows={sectionsQuery.data?.items ?? []} rowKey={(row) => row.id} />
            <Pagination page={page} pageSize={ACADEMIC_PAGE_SIZE} total={sectionsQuery.data?.total} totalPages={sectionsQuery.data?.totalPages} onPageChange={setPage} />
          </Card>
        </>
      ) : null}

      {tab === 'schedules' ? (
        <>
          <Card title="Agregar horario">
            <form className="form" onSubmit={handleSubmit}>
              <div className="form-row">
                <Select label="Sección" options={sectionOptions} placeholder="Selecciona una sección" value={scheduleForm.sectionId} onChange={(e) => setScheduleForm((f) => ({ ...f, sectionId: e.target.value }))} required />
                <Select label="Día" options={WEEK_DAYS} value={scheduleForm.dayOfWeek} onChange={(e) => setScheduleForm((f) => ({ ...f, dayOfWeek: e.target.value }))} />
                <Input label="Inicio" type="time" value={scheduleForm.startTime} onChange={(e) => setScheduleForm((f) => ({ ...f, startTime: e.target.value }))} required />
                <Input label="Fin" type="time" value={scheduleForm.endTime} onChange={(e) => setScheduleForm((f) => ({ ...f, endTime: e.target.value }))} required />
                <Input label="Aula (opcional)" value={scheduleForm.room} onChange={(e) => setScheduleForm((f) => ({ ...f, room: e.target.value }))} />
              </div>
              {formError ? <div className="alert alert--error" role="alert">{formError}</div> : null}
              <div className="btn-row btn-row--footer">
                <Button type="submit" loading={pending} disabled={!scheduleForm.sectionId}>Agregar horario</Button>
              </div>
            </form>
          </Card>
          <Card title="Horarios de la sección" flush>
            {schedulesQuery.isLoading ? <SpinnerOverlay /> : null}
            <Table
              columns={scheduleColumns}
              rows={schedulesQuery.data ?? []}
              rowKey={(row) => row.id}
              emptyMessage={scheduleForm.sectionId ? 'Esta sección no tiene horarios.' : 'Selecciona una sección para ver sus horarios.'}
            />
          </Card>
        </>
      ) : null}
    </div>
  );
}
