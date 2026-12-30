import { ErrorDeTienda, type Contexto, type Pedido, type Usuario } from '../../tipos';

// #region fallo
export function verPedido(ctx: Contexto, usuario: Usuario, pedidoId: number): Pedido {
  // El dueño forma parte de la búsqueda: un pedido ajeno, sencillamente, no aparece.
  const pedido = ctx.db
    .prepare('SELECT * FROM pedidos WHERE id = ? AND usuarioId = ?')
    .get(pedidoId, usuario.id) as Pedido | undefined;

  if (!pedido) {
    ctx.registro.anotar({ evento: 'pedido_no_accesible', usuarioId: usuario.id, pedidoId });
    throw new ErrorDeTienda(404, 'No existe ese pedido.');
  }
  return pedido;
}
// #endregion
