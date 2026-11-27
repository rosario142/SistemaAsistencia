import { NavLink } from 'react-router-dom';
import { useAuth } from '@/features/auth/use-auth';
import { BrandMark } from '@/shared/ui/BrandMark';
import { cn } from '@/shared/utils/cn';

interface NavItem {
  to: string;
  label: string;
  testId: string;
  /** Coincidencia exacta (para la raíz `/`). */
  end?: boolean;
}

const MAIN_NAV: NavItem[] = [
  { to: '/', label: 'Inicio', testId: 'nav-home', end: true },
  { to: '/attendance', label: 'Asistencia', testId: 'nav-attendance' },
  { to: '/alerts', label: 'Alertas', testId: 'nav-alerts' },
  { to: '/justifications', label: 'Justificaciones', testId: 'nav-justifications' },
  { to: '/reports', label: 'Reportes', testId: 'nav-reports' },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/academic', label: 'Gestión académica', testId: 'nav-admin-academic' },
  { to: '/enrollment', label: 'Matrícula', testId: 'nav-admin-enrollment' },
  { to: '/admin/users', label: 'Usuarios', testId: 'nav-admin-users' },
  { to: '/admin/policies', label: 'Políticas de asistencia', testId: 'nav-admin-policies' },
  { to: '/admin/audit', label: 'Auditoría', testId: 'nav-admin-audit' },
];

function NavList({ items }: { items: NavItem[] }) {
  return (
    <ul className="nav__list">
      {items.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={item.end}
            data-testid={item.testId}
            className={({ isActive }) => cn('nav__link', isActive && 'nav__link--active')}
          >
            {item.label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/** Barra lateral de navegación; la sección de administración solo es visible para ADMIN. */
export function Sidebar() {
  const { hasRole } = useAuth();
  const showAdminSection = hasRole('ADMIN');

  return (
    <aside className="layout__sidebar sidebar">
      <div className="sidebar__brand">
        <BrandMark />
        <span className="sidebar__brand-text">
          <span className="sidebar__name">SICAE</span>
          <span className="sidebar__institute">Instituto de Educación</span>
        </span>
      </div>

      <nav className="sidebar__nav" aria-label="Navegación principal">
        <p className="nav__section-title">General</p>
        <NavList items={MAIN_NAV} />

        {showAdminSection ? (
          <>
            <p className="nav__section-title">Administración</p>
            <NavList items={ADMIN_NAV} />
          </>
        ) : null}
      </nav>

      <p className="sidebar__footer">Asistencia Estudiantil · Uso autorizado</p>
    </aside>
  );
}
