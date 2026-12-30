import { expect, test, type Page } from '@playwright/test';

async function entrar(page: Page) {
  await page.getByLabel('Contraseña').fill('paraguas-azul-7');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('Hola, Ana Robles')).toBeVisible();
}

test('comprar de principio a fin', async ({ page }) => {
  await page.goto('/tienda');
  await page.getByLabel('Buscar en el catálogo').fill('portera');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'El Sereno' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Añadir La Portera a la cesta' }).click();

  await entrar(page);
  await page.getByLabel('Dirección de entrega').fill('Calle del Olmo 3');
  await page.getByLabel('Cupón, si tienes').fill('BIENVENIDA');
  await page.getByRole('button', { name: 'Hacer el pedido' }).click();
  await expect(page.getByText(/Pedido \d+ hecho\. Total: 76,05/)).toBeVisible();

  await page.getByRole('button', { name: 'Pagar' }).first().click();
  await expect(page.getByText(/Pedido \d+ pagado/)).toBeVisible();
});

test('un cupón caducado se rechaza y la cesta no se pierde', async ({ page }) => {
  await page.goto('/tienda');
  await page.getByRole('button', { name: 'Añadir El Sereno a la cesta' }).click();
  await entrar(page);
  await page.getByLabel('Dirección de entrega').fill('Calle del Olmo 3');
  await page.getByLabel('Cupón, si tienes').fill('FERIA24');
  await page.getByRole('button', { name: 'Hacer el pedido' }).click();
  await expect(page.getByText('Ese cupón no es válido.')).toBeVisible();
  await expect(page.getByText('1 × El Sereno').first()).toBeVisible();
});

test('se nota en qué tienda estás', async ({ page }) => {
  await page.goto('/tienda');
  await expect(page.getByText('Estás en la tienda segura.')).toBeVisible();
  await page.getByRole('button', { name: 'Ir a la vulnerable' }).click();
  await expect(page.getByText('Es insegura a propósito.', { exact: false }).first()).toBeVisible();
});
