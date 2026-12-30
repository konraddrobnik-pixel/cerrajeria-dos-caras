import { join } from 'node:path';
import express from 'express';

const puerto = Number(process.env.PUERTO ?? 4200);
const carpeta = join(__dirname, '..', '..', 'web', 'dist', 'demostracion', 'browser');

express()
  .use(express.static(carpeta))
  .listen(puerto, '127.0.0.1', () => console.log(`\n  Demostración en http://localhost:${puerto}\n`));
