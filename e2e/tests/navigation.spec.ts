import { expect, test } from '@playwright/test';

/**
 * Flujo de administrador: inicia sesión con el usuario del seed y verifica que
 * las pantallas nuevas (académica, matrícula, alertas y auditoría) son
 * navegables desde la barra lateral.
 * Requiere PostgreSQL activo, migración + seed aplicados (ver README).
 */
test('un ADMIN ve y abre las pantallas de gestión', async ({ page }) => {
  await page.goto('/login');
  await page.getByTestId('login-email').fill('admin@sicae.edu');
  await page.getByTestId('login-password').fill('Password123!');
  await page.getByTestId('login-submit').click();

  await expect(page.getByTestId('nav-admin-academic')).toBeVisible();
  await expect(page.getByTestId('nav-admin-enrollment')).toBeVisible();
  await expect(page.getByTestId('nav-admin-audit')).toBeVisible();

  await page.getByTestId('nav-admin-academic').click();
  await expect(page.getByRole('heading', { name: 'Gestión académica', exact: true })).toBeVisible();

  await page.getByTestId('nav-admin-enrollment').click();
  await expect(page.getByRole('heading', { name: 'Matrícula', exact: true })).toBeVisible();

  await page.getByTestId('nav-admin-audit').click();
  await expect(page.getByRole('heading', { name: 'Auditoría', exact: true })).toBeVisible();

  await page.getByTestId('nav-alerts').click();
  await expect(page.getByRole('heading', { name: 'Alertas y seguimiento', exact: true })).toBeVisible();
});
