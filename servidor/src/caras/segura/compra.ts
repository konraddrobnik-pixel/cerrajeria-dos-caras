import { ErrorDeTienda, type Contexto, type LineaPedida } from '../../tipos';

// #region fallo
export function calcularTotal(ctx: Contexto, lineas: LineaPedida[]): number {
  const precioDe = ctx.db.prepare('SELECT precio FROM productos WHERE id = ? AND publicado = 1');

  // Del navegador solo se acepta qué y cuánto. El precio lo pone la tienda.
  return lineas.reduce((suma, { productoId, cantidad, precio }) => {
    const producto = precioDe.get(productoId) as { precio: number } | undefined;
    if (!producto) throw new ErrorDeTienda(400, 'Hay un producto que no está a la venta.');
    if (precio !== undefined && precio !== producto.precio) {
      ctx.registro.anotar({ evento: 'precio_manipulado', productoId, precio });
    }
    return suma + producto.precio * cantidad;
  }, 0);
}
// #endregion
