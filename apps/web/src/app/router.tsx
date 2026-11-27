import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from './layout/AppLayout';
import { NotFoundPage } from './not-found-page';
import { LoginPage } from '@/features/auth/login-page';
import { ForgotPasswordPage } from '@/features/auth/forgot-password-page';
import { ResetPasswordPage } from '@/features/auth/reset-password-page';
import { AcademicPage } from '@/features/academic/academic-page';
import { EnrollmentPage } from '@/features/enrollment/enrollment-page';
import { AlertsPage } from '@/features/followup/alerts-page';
import { DashboardResumen } from '@/features/attendance/dashboard-resumen';
import { SessionPage } from '@/features/attendance/session-page';
import { SessionsPage } from '@/features/attendance/sessions-page';
import { JustificationsPage } from '@/features/justifications/justifications-page';
import { ReportsPage } from '@/features/reports/reports-page';
import { AuditPage } from '@/features/admin/audit-page';
import { PoliciesPage } from '@/features/admin/policies-page';
import { UsersPage } from '@/features/admin/users-page';

/**
 * Árbol de rutas (react-router-dom v7):
 * - `/login`, `/forgot-password` y `/reset-password` son públicas.
 * - El resto vive bajo `AppLayout`, que envuelve todo en `AuthGuard`.
 * - `*` renderiza el 404 dentro del layout.
 */
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <DashboardResumen /> },
      { path: 'attendance', element: <SessionsPage /> },
      { path: 'attendance/session/:sessionId', element: <SessionPage /> },
      { path: 'academic', element: <AcademicPage /> },
      { path: 'enrollment', element: <EnrollmentPage /> },
      { path: 'alerts', element: <AlertsPage /> },
      { path: 'justifications', element: <JustificationsPage /> },
      { path: 'reports', element: <ReportsPage /> },
      { path: 'admin/users', element: <UsersPage /> },
      { path: 'admin/policies', element: <PoliciesPage /> },
      { path: 'admin/audit', element: <AuditPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
