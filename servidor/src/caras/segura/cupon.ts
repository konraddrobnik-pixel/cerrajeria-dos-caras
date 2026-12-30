import { ErrorDeTienda, type Contexto } from '../../tipos';

// #region fallo
export function descuento(ctx: Contexto, codigo: string): number {
  const cupon = ctx.db
    .prepare('SELECT porcentaje, caduca FROM cupones WHERE codigo = ?')
    .get(codigo) as { porcentaje: number; caduca: string } | undefined;

  const caduca = Date.parse(cupon?.caduca ?? '');

  // Ante la duda, no. Un cupón ilegible vale lo mismo que uno caducado.
  if (!cupon || Number.isNaN(caduca) || caduca < ctx.ahora()) {
    ctx.registro.anotar({ evento: 'cupon_rechazado', codigo });
    throw new ErrorDeTienda(400, 'Ese cupón no es válido.');
  }
  return cupon.porcentaje;
}
// #endregion
