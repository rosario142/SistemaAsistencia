import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '@/shared/api-client/client';
import { authApi } from '@/shared/api-client/endpoints';
import { AuthShell } from '@/shared/ui/AuthShell';
import { BrandMark } from '@/shared/ui/BrandMark';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Página pública para solicitar el enlace de restablecimiento (RF-ID-05). */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    if (!EMAIL_PATTERN.test(email.trim())) {
      setFieldError('Introduce un correo válido.');
      return;
    }
    setFieldError(undefined);
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      // El backend responde igual aunque el correo no exista (no enumerar cuentas).
      setSent(true);
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : 'No se pudo enviar la solicitud. Inténtalo de nuevo.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <section className="login-card card" aria-labelledby="forgot-title">
        <header className="login-card__brand">
          <BrandMark />
          <div>
            <h1 className="login-card__title" id="forgot-title">
              Recuperar contraseña
            </h1>
            <p className="login-card__subtitle">SICAE — Instituto de Educación</p>
          </div>
        </header>

        {sent ? (
          <div className="alert alert--success" role="status" data-testid="forgot-success">
            Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.
            Revisa también la carpeta de spam.
          </div>
        ) : (
          <form className="login-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
            {error ? (
              <div className="alert alert--error" role="alert">
                {error}
              </div>
            ) : null}
            <p className="muted">
              Introduce tu correo institucional y te enviaremos un enlace de un solo uso, válido
              durante 30 minutos.
            </p>
            <Input
              label="Correo electrónico"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="usuario@sicae.edu"
              value={email}
              error={fieldError}
              data-testid="forgot-email"
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldError) setFieldError(undefined);
              }}
            />
            <Button
              type="submit"
              variant="primary"
              className="btn--block"
              loading={submitting}
              loadingText="Enviando…"
              data-testid="forgot-submit"
            >
              Enviar enlace
            </Button>
          </form>
        )}

        <footer className="login-card__footer">
          <Link to="/login" className="link-button">
            Volver al inicio de sesión
          </Link>
        </footer>
      </section>
    </AuthShell>
  );
}
