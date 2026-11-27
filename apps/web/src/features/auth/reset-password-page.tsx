import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError } from '@/shared/api-client/client';
import { authApi } from '@/shared/api-client/endpoints';
import { AuthShell } from '@/shared/ui/AuthShell';
import { BrandMark } from '@/shared/ui/BrandMark';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';

interface FieldErrors {
  newPassword?: string;
  confirmPassword?: string;
}

/** Página pública que completa el restablecimiento con el token del correo (RF-ID-05). */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const tokenMissing = token.trim().length === 0;

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (newPassword.length < 8) {
      errors.newPassword = 'La contraseña debe tener al menos 8 caracteres.';
    }
    if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Las contraseñas no coinciden.';
    }
    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setFormError(null);
    if (tokenMissing) {
      setFormError('El enlace no incluye un token válido. Solicita uno nuevo.');
      return;
    }

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await authApi.resetPassword(token, newPassword);
      setDone(true);
    } catch (cause) {
      setFormError(
        cause instanceof ApiError
          ? cause.message
          : 'No se pudo restablecer la contraseña. Inténtalo de nuevo.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell>
      <section className="login-card card" aria-labelledby="reset-title">
        <header className="login-card__brand">
          <BrandMark />
          <div>
            <h1 className="login-card__title" id="reset-title">
              Nueva contraseña
            </h1>
            <p className="login-card__subtitle">SICAE — Instituto de Educación</p>
          </div>
        </header>

        {done ? (
          <div className="alert alert--success" role="status" data-testid="reset-success">
            Tu contraseña se actualizó correctamente. Ya puedes iniciar sesión.
          </div>
        ) : (
          <form className="login-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
            {formError ? (
              <div className="alert alert--error" role="alert">
                {formError}
              </div>
            ) : null}
            {tokenMissing ? (
              <p className="muted">
                Abre el enlace completo que recibiste por correo (incluye el parámetro
                <code> ?token=…</code>).
              </p>
            ) : null}
            <Input
              label="Nueva contraseña"
              type="password"
              name="newPassword"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={newPassword}
              error={fieldErrors.newPassword}
              data-testid="reset-password"
              onChange={(event) => {
                setNewPassword(event.target.value);
                if (fieldErrors.newPassword) {
                  setFieldErrors((prev) => ({ ...prev, newPassword: undefined }));
                }
              }}
            />
            <Input
              label="Confirmar contraseña"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repite la contraseña"
              value={confirmPassword}
              error={fieldErrors.confirmPassword}
              data-testid="reset-confirm-password"
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }
              }}
            />
            <Button
              type="submit"
              variant="primary"
              className="btn--block"
              loading={submitting}
              loadingText="Guardando…"
              data-testid="reset-submit"
            >
              Guardar contraseña
            </Button>
          </form>
        )}

        <footer className="login-card__footer">
          {done ? (
            <Button variant="primary" className="btn--block" onClick={() => navigate('/login')}>
              Ir al inicio de sesión
            </Button>
          ) : (
            <Link to="/login" className="link-button">
              Volver al inicio de sesión
            </Link>
          )}
        </footer>
      </section>
    </AuthShell>
  );
}
