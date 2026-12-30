import { timingSafeEqual } from 'node:crypto';
import { firmar } from '../../firma';
import { ErrorDeTienda, type AvisoBanco, type Contexto } from '../../tipos';

const MARGEN = 5 * 60 * 1000;

// #region fallo
export function comprobarAviso(ctx: Contexto, aviso: AvisoBanco): void {
  const marca = aviso.marcaDeTiempo ?? '';
  const reciente = Math.abs(ctx.ahora() - Number(marca || NaN)) <= MARGEN;

  // Se recalcula la firma con el secreto compartido y se comparan en tiempo constante.
  const esperada = Buffer.from(firmar(ctx.secretoBanco, marca, aviso.cuerpoOriginal));
  const recibida = Buffer.from(aviso.firma ?? '');
  const autentica = recibida.length === esperada.length && timingSafeEqual(recibida, esperada);

  if (!reciente || !autentica) {
    ctx.registro.anotar({ evento: 'aviso_de_pago_falso' });
    throw new ErrorDeTienda(401, 'La firma del aviso no es válida.');
  }
}
// #endregion
