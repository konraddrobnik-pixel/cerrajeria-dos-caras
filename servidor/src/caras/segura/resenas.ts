import type { Contexto } from '../../tipos';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

// #region fallo
export function limpiarResena(ctx: Contexto, texto: string): string {
  // Cada carácter peligroso se convierte en un símbolo inofensivo: <script> deja de ser una orden.
  const limpio = texto.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
  if (limpio !== texto) ctx.registro.anotar({ evento: 'resena_saneada' });
  return limpio;
}
// #endregion
