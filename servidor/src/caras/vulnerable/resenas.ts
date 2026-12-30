import type { Contexto } from '../../tipos';

// #region fallo
export function limpiarResena(_ctx: Contexto, texto: string): string {
  // Fallo: la reseña se guarda tal cual, con sus etiquetas, y luego se muestra a todos.
  return texto;
}
// #endregion
