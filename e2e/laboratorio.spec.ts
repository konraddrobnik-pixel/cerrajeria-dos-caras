import { expect, test } from '@playwright/test';

test('todos los ataques entran en la vulnerable y ninguno en la segura', async ({ page }) => {
  await page.goto('/');
  const llave = page.getByRole('group', { name: 'Los fallos' }).getByRole('button');
  const n = await llave.count();
  expect(n).toBeGreaterThanOrEqual(7);

  for (let i = 0; i < n; i++) {
    await llave.nth(i).click();
    await page.getByRole('button', { name: 'Probar en las dos tiendas' }).click();
    const puertas = page.locator('app-puerta');
    await expect(puertas.nth(0)).toContainText('El ataque entra');
    await expect(puertas.nth(1)).toContainText('El ataque no pasa');
  }
  await expect(page.getByRole('status')).toHaveText(
    `${n} de ${n} probados. Han entrado en la vulnerable: ${n}. En la segura: 0.`,
  );
});

test('cada paso enseña lo que se envió y lo que se recibió', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Probar en las dos tiendas' }).click();
  const segura = page.locator('app-puerta').nth(1);
  await segura.getByText('Pide el 1002, que es de Bruno').click();
  await expect(segura.getByText('GET /pedidos/1002')).toBeVisible();
  await expect(segura.getByText('No existe ese pedido.', { exact: false }).first()).toBeVisible();
});

test('la página cabe en la pantalla, sin desplazamiento lateral', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Probar en las dos tiendas' }).click();
  await expect(page.getByText('El ataque entra')).toBeVisible();
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(sobra).toBeLessThanOrEqual(0);
});
