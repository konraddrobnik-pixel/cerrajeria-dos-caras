import type { Contexto, Producto } from '../../tipos';

// #region fallo
export function buscar(ctx: Contexto, texto: string): Producto[] {
  // Fallo: lo que escribe el cliente pasa a formar parte de la consulta.
  const consulta = `
    SELECT id, nombre, tipo, descripcion, precio, dibujo FROM productos
    WHERE publicado = 1 AND nombre LIKE '%${texto}%'`;

  return ctx.db.prepare(consulta).all() as unknown as Producto[];
}
// #endregion
