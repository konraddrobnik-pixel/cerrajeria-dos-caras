import { createHmac } from 'node:crypto';

/** Lo que firma el banco: la hora del envío y el cuerpo exacto, separados por un punto. */
export function firmar(secreto: string, marcaDeTiempo: string, cuerpo: string): string {
  return createHmac('sha256', secreto).update(`${marcaDeTiempo}.${cuerpo}`).digest('hex');
}
