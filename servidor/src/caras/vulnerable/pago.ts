import type { AvisoBanco, Contexto } from '../../tipos';

// #region fallo
export function comprobarAviso(_ctx: Contexto, _aviso: AvisoBanco): void {
  // Fallo: cualquiera que conozca la dirección puede hacerse pasar por el banco.
}
// #endregion
