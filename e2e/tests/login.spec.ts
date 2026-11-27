import { expect, test } from '@playwright/test';

/** Flujo base: la página de login es pública y valida los campos obligatorios. */
test('muestra el formulario de acceso y valida el correo', async ({ page }) => {
  await page.goto('/login');

  await expect(page.getByRole('heading', { name: 'SICAE' })).toBeVisible();
  await expect(page.getByTestId('login-email')).toBeVisible();
  await expect(page.getByTestId('login-password')).toBeVisible();

  await page.getByTestId('login-submit').click();
  await expect(page.getByText('El correo es obligatorio.')).toBeVisible();
});
