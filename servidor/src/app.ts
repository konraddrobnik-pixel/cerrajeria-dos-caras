import { existsSync } from 'node:fs';
import { join } from 'node:path';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { CASOS } from './laboratorio/casos';
import { codigoDe, probar } from './laboratorio/probar';
import type { Registro } from './registro';
import { crearContexto, crearTienda } from './tienda';
import type { Cara } from './tipos';

const WEB = join(__dirname, '..', '..', 'web', 'dist', 'web', 'browser');

export function crearApp(registroDe: (cara: Cara) => Registro): Express {
  const app = express();
  app.use(
    helmet({
      contentSecurityPolicy: {
        // Angular inserta los estilos de cada componente en la página.
        directives: { 'style-src': ["'self'", "'unsafe-inline'"], 'upgrade-insecure-requests': null },
      },
      strictTransportSecurity: false, // solo se sirve en local, sin HTTPS
    }),
  );

  for (const cara of ['vulnerable', 'segura'] as const) {
    app.use(`/api/${cara}`, crearTienda(cara, crearContexto(registroDe(cara))));
  }

  app.get('/api/laboratorio', (_req, res) => {
    res.json(
      CASOS.map(({ probar: _probar, ...caso }) => ({
        ...caso,
        codigo: { vulnerable: codigoDe({ ...caso, probar: _probar }, 'vulnerable'), segura: codigoDe({ ...caso, probar: _probar }, 'segura') },
      })),
    );
  });

  app.post('/api/laboratorio/:id', async (req, res) => {
    const caso = CASOS.find((c) => c.id === req.params.id);
    if (!caso) {
      res.status(404).json({ error: 'No existe esa prueba.' });
      return;
    }
    res.json({ vulnerable: await probar(caso, 'vulnerable'), segura: await probar(caso, 'segura') });
  });

  if (existsSync(WEB)) {
    app.use(express.static(WEB));
    app.get('/{*ruta}', (_req, res) => res.sendFile(join(WEB, 'index.html')));
  }
  return app;
}
