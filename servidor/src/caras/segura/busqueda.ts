import type { Contexto, Producto } from '../../tipos';

// #region fallo
export function buscar(ctx: Contexto, texto: string): Producto[] {
  // El texto viaja aparte, como dato. La base nunca lo interpreta como orden.
  const consulta = `
    SELECT id, nombre, tipo, descripcion, precio, dibujo FROM productos
    WHERE publicado = 1 AND instr(lower(nombre), lower(?)) > 0`;

  return ctx.db.prepare(consulta).all(texto) as unknown as Producto[];
}
// #endregion
