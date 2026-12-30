import { coincide, RESUMEN_DE_RELLENO } from '../../claves';
import { ErrorDeTienda, type Contexto, type Usuario } from '../../tipos';

const MAXIMO = 5;
const VENTANA = 15 * 60 * 1000;

// #region fallo
export function acceder(ctx: Contexto, correo: string, clave: string, ip: string): Usuario {
  const intento = `${correo.toLowerCase()}|${ip}`;
  if (ctx.sesiones.fallosRecientes(intento, VENTANA) >= MAXIMO) {
    ctx.registro.anotar({ evento: 'acceso_bloqueado', correo, ip });
    throw new ErrorDeTienda(429, 'Demasiados intentos. Prueba dentro de quince minutos.');
  }

  const fila = ctx.db
    .prepare('SELECT id, nombre, correo, clave FROM usuarios WHERE correo = ?')
    .get(correo) as (Usuario & { clave: string }) | undefined;

  // Mismo trabajo y mismo mensaje, exista o no el correo.
  const correcta = coincide(clave, fila?.clave ?? RESUMEN_DE_RELLENO);
  if (!fila || !correcta) {
    ctx.sesiones.anotarFallo(intento);
    ctx.registro.anotar({ evento: 'acceso_fallido', correo, ip });
    throw new ErrorDeTienda(401, 'El correo o la contraseña no son correctos.');
  }

  ctx.sesiones.olvidarFallos(intento);
  return { id: fila.id, nombre: fila.nombre, correo: fila.correo };
}
// #endregion
