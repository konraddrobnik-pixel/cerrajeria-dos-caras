import { coincide } from '../../claves';
import { ErrorDeTienda, type Contexto, type Usuario } from '../../tipos';

// #region fallo
export function acceder(ctx: Contexto, correo: string, clave: string, _ip: string): Usuario {
  const fila = ctx.db
    .prepare('SELECT id, nombre, correo, clave FROM usuarios WHERE correo = ?')
    .get(correo) as (Usuario & { clave: string }) | undefined;

  // Fallo: mensajes distintos (se sabe qué correos existen) y ningún límite de intentos.
  if (!fila) throw new ErrorDeTienda(401, 'Ese correo no está registrado.');
  if (!coincide(clave, fila.clave)) throw new ErrorDeTienda(401, 'La contraseña no es correcta.');

  return { id: fila.id, nombre: fila.nombre, correo: fila.correo };
}
// #endregion
