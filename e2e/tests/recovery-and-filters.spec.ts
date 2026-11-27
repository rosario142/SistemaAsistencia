import { expect, test, type Page } from '@playwright/test';

/** Inicia sesión con el usuario ADMIN del seed. */
async function loginAsAdmin(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByTestId('login-email').fill('admin@sicae.edu');
  await page.getByTestId('login-password').fill('Password123!');
  await page.getByTestId('login-submit').click();
  await expect(page.getByTestId('nav-admin-enrollment')).toBeVisible();
}

/**
 * RF-ID-05: el flujo de recuperación es público y accesible desde el login.
 * No se envía el formulario para no depender de un servidor SMTP en E2E.
 */
test('la recuperación de contraseña es pública y accesible desde el login', async ({ page }) => {
  await page.goto('/login');
  await page.getByTestId('login-forgot-link').click();

  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByRole('heading', { name: 'Recuperar contraseña' })).toBeVisible();
  await expect(page.getByTestId('forgot-email')).toBeVisible();

  await page.goto('/reset-password?token=token-de-prueba');
  await expect(page.getByRole('heading', { name: 'Nueva contraseña' })).toBeVisible();
  await expect(page.getByTestId('reset-password')).toBeVisible();
  await expect(page.getByTestId('reset-confirm-password')).toBeVisible();
});

/** RF-EN-03 y RF-AT-03: los filtros por estudiante/estado están en la SPA. */
test('un ADMIN ve los filtros de matrícula y asistencia', async ({ page }) => {
  await loginAsAdmin(page);

  await page.getByTestId('nav-admin-enrollment').click();
  await page.getByRole('tab', { name: 'Matrículas' }).click();
  await expect(page.getByTestId('enrollment-filter-student')).toBeVisible();

  await page.getByTestId('nav-attendance').click();
  await page.getByRole('tab', { name: 'Registros' }).click();
  await expect(page.getByTestId('attendance-filter-session')).toBeVisible();
  await expect(page.getByTestId('attendance-filter-student')).toBeVisible();
  await expect(page.getByTestId('attendance-filter-status')).toBeVisible();
});

/** RF-JU-02: el filtro por estudiante sólo se muestra a quien puede revisar. */
test('un ADMIN ve el filtro de estudiante en justificaciones', async ({ page }) => {
  await loginAsAdmin(page);

  await page.getByTestId('nav-justifications').click();
  await expect(page.getByTestId('justifications-filter-status')).toBeVisible();
  await expect(page.getByTestId('justifications-filter-student')).toBeVisible();
});
