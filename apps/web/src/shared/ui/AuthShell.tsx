import type { ReactNode } from 'react';
import { BrandMark } from './BrandMark';

interface AuthShellProps {
  children: ReactNode;
}

const HIGHLIGHTS = [
  'Marcado de asistencia por sesión y docente.',
  'Justificaciones con adjuntos y revisión coordinada.',
  'Alertas de riesgo y reportes exportables.',
];

/** Marco visual común de las páginas públicas de autenticación. */
export function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="auth-shell">
      <aside className="auth-hero">
        <div className="auth-hero__pattern" aria-hidden="true" />
        <div className="auth-hero__content">
          <div className="auth-hero__brand">
            <BrandMark className="auth-hero__crest" />
            <div>
              <p className="auth-hero__name">SICAE</p>
              <p className="auth-hero__institute">Instituto de Educación</p>
            </div>
          </div>

          <p className="auth-hero__eyebrow">Portal institucional</p>
          <h2 className="auth-hero__headline">
            Una gestión de asistencia clara, trazable y enfocada en el éxito académico.
          </h2>
          <p className="auth-hero__copy">
            Centraliza sesiones, justificaciones, seguimiento y reportes con la confianza de un
            registro único institucional.
          </p>

          <ul className="auth-hero__highlights">
            {HIGHLIGHTS.map((item) => (
              <li key={item}>
                <span aria-hidden="true">◆</span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <footer className="auth-hero__footer">
          Sistema de Control de Asistencia Estudiantil · Uso autorizado
        </footer>
      </aside>

      <main className="auth-shell__content">{children}</main>
    </div>
  );
}
