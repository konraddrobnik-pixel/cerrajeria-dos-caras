import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/** Guarda «sal:resumen». scrypt es lento a propósito, para encarecer los ataques de fuerza bruta. */
export function resumir(clave: string): string {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${scryptSync(clave, sal, 32).toString('hex')}`;
}

export function coincide(clave: string, guardada: string): boolean {
  const [sal = '', resumen = ''] = guardada.split(':');
  const esperado = Buffer.from(resumen, 'hex');
  return timingSafeEqual(scryptSync(clave, Buffer.from(sal, 'hex'), 32), esperado);
}

/** Resumen de relleno: se compara cuando el usuario no existe, para tardar lo mismo. */
export const RESUMEN_DE_RELLENO = resumir(randomBytes(16).toString('hex'));
