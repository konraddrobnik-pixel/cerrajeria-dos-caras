import type { Contexto, LineaPedida } from '../../tipos';

// #region fallo
export function calcularTotal(_ctx: Contexto, lineas: LineaPedida[]): number {
  // Fallo: se fía del precio que manda el navegador, y el cliente puede cambiarlo.
  return lineas.reduce((suma, linea) => suma + (linea.precio ?? 0) * linea.cantidad, 0);
}
// #endregion
