import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CASOS } from './casos';
import { codigoDe, probar } from './probar';

/** Lanza los seis ataques de verdad y guarda lo ocurrido, para la demostración sin servidor. */
async function grabar(): Promise<void> {
  const casos = CASOS.map(({ probar: _probar, ...datos }, i) => ({
    ...datos,
    codigo: { vulnerable: codigoDe(CASOS[i]!, 'vulnerable'), segura: codigoDe(CASOS[i]!, 'segura') },
  }));
  const resultados: Record<string, unknown> = {};
  for (const caso of CASOS) {
    resultados[caso.id] = { vulnerable: await probar(caso, 'vulnerable'), segura: await probar(caso, 'segura') };
  }

  const carpeta = join(__dirname, '..', '..', '..', 'web', 'demostracion');
  mkdirSync(carpeta, { recursive: true });
  const ocultarSesiones = (clave: string, valor: unknown) => (clave === 'sesion' ? '(oculta)' : valor);
  writeFileSync(join(carpeta, 'laboratorio.json'), JSON.stringify({ casos, resultados }, ocultarSesiones));
  console.log(`Grabados ${CASOS.length} ataques.`);
}

void grabar();
