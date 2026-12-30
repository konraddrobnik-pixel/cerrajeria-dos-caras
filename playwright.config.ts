import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://127.0.0.1:4100', locale: 'es-ES', trace: 'retain-on-failure', channel: process.env.NAVEGADOR },
  projects: [
    { name: 'escritorio', testIgnore: 'demostracion.spec.ts', use: { ...devices['Desktop Chrome'] } },
    { name: 'movil', testIgnore: 'demostracion.spec.ts', use: { ...devices['Pixel 7'] } },
    {
      name: 'demostracion',
      testMatch: 'demostracion.spec.ts',
      use: { ...devices['Pixel 7'], baseURL: 'http://127.0.0.1:4101' },
    },
  ],
  webServer: [
    { command: 'npm start', url: 'http://127.0.0.1:4100/api/laboratorio', env: { PUERTO: '4100' } },
    { command: 'npm run demo:ver', url: 'http://127.0.0.1:4101/laboratorio.json', env: { PUERTO: '4101' } },
  ],
});
