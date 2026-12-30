import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export interface Suceso {
  evento: string;
  ip?: string;
  [dato: string]: string | number | undefined;
}

export interface Registro {
  anotar(suceso: Suceso): void;
}

/** Una línea JSON por suceso. Nunca se anotan contraseñas ni identificadores de sesión. */
export function registroEnArchivo(ruta: string): Registro {
  mkdirSync(dirname(ruta), { recursive: true });
  return {
    anotar: (suceso) =>
      appendFileSync(ruta, JSON.stringify({ fecha: new Date().toISOString(), ...suceso }) + '\n'),
  };
}

export function registroEnMemoria(): Registro & { sucesos: Suceso[] } {
  const sucesos: Suceso[] = [];
  return { sucesos, anotar: (suceso) => void sucesos.push(suceso) };
}
