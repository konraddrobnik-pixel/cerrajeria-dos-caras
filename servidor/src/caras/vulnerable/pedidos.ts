import { ErrorDeTienda, type Contexto, type Pedido, type Usuario } from '../../tipos';

// #region fallo
export function verPedido(ctx: Contexto, _usuario: Usuario, pedidoId: number): Pedido {
  // Fallo: comprueba que hay sesión, pero no de quién es el pedido.
  const pedido = ctx.db
    .prepare('SELECT * FROM pedidos WHERE id = ?')
    .get(pedidoId) as Pedido | undefined;

  if (!pedido) throw new ErrorDeTienda(404, 'No existe ese pedido.');
  return pedido;
}
// #endregion
