import { randomBytes } from 'node:crypto';
import type { Usuario } from './tipos';

const DURACION = 60 * 60 * 1000;

export class Sesiones {
  private readonly abiertas = new Map<string, { usuario: Usuario; caduca: number }>();
  private readonly fallos = new Map<string, { veces: number; desde: number }>();

  constructor(private readonly ahora: () => number) {}

  abrir(usuario: Usuario): string {
    const llave = randomBytes(32).toString('base64url');
    this.abiertas.set(llave, { usuario, caduca: this.ahora() + DURACION });
    return llave;
  }

  buscar(llave: string | undefined): Usuario | undefined {
    if (!llave) return undefined;
    const sesion = this.abiertas.get(llave);
    if (!sesion) return undefined;
    if (sesion.caduca < this.ahora()) {
      this.abiertas.delete(llave);
      return undefined;
    }
    return sesion.usuario;
  }

  fallosRecientes(clave: string, ventana: number): number {
    const anotado = this.fallos.get(clave);
    if (!anotado || this.ahora() - anotado.desde > ventana) {
      this.fallos.delete(clave);
      return 0;
    }
    return anotado.veces;
  }

  anotarFallo(clave: string): void {
    const anotado = this.fallos.get(clave);
    if (anotado) anotado.veces += 1;
    else this.fallos.set(clave, { veces: 1, desde: this.ahora() });
  }

  olvidarFallos(clave: string): void {
    this.fallos.delete(clave);
  }
}
