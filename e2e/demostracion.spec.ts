import { expect, test } from '@playwright/test';

test('la demostración funciona sin servidor y avisa de que es una grabación', async ({ page }) => {
  const llamadas: string[] = [];
  page.on('request', (peticion) => llamadas.push(new URL(peticion.url()).pathname));

  await page.goto('/');
  await expect(page.getByText('Esto es una demostración')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Tienda', exact: true })).toHaveCount(0);

  const llave = page.getByRole('group', { name: 'Los fallos' }).getByRole('button');
  const n = await llave.count();
  for (let i = 0; i < n; i++) {
    await llave.nth(i).click();
    await page.getByRole('button', { name: 'Ver el ataque en las dos tiendas' }).click();
    await expect(page.locator('app-puerta').nth(0)).toContainText('El ataque entra');
    await expect(page.locator('app-puerta').nth(1)).toContainText('El ataque no pasa');
  }
  expect(llamadas.filter((ruta) => ruta.includes('/api/'))).toEqual([]);
});
