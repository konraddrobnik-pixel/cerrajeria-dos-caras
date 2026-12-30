import type { Contexto } from '../../tipos';

// #region fallo
export function descuento(ctx: Contexto, codigo: string): number {
  const cupon = ctx.db
    .prepare('SELECT porcentaje, caduca FROM cupones WHERE codigo = ?')
    .get(codigo) as { porcentaje: number; caduca: string } | undefined;
  if (!cupon) return 0;

  try {
    const caduca = new Date(cupon.caduca).toISOString();
    if (caduca < new Date(ctx.ahora()).toISOString()) return 0;
  } catch {
    // Fallo: si la fecha no se entiende, se salta la comprobación y sigue adelante.
  }
  return cupon.porcentaje;
}
// #endregion
