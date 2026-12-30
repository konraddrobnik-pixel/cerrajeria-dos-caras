import type { DatabaseSync } from 'node:sqlite';
import type { Registro } from './registro';
import type { Sesiones } from './sesiones';

export type Cara = 'vulnerable' | 'segura';

export interface Producto {
  id: number;
  nombre: string;
  tipo: string;
  descripcion: string;
  precio: number; // en céntimos, para no perder decimales
  dibujo: string;
}

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
}

export interface LineaPedida {
  productoId: number;
  cantidad: number;
  precio?: number;
}

export interface Pedido {
  id: number;
  usuarioId: number;
  direccion: string;
  total: number;
  estado: 'pendiente' | 'pagado';
  detalle: string;
}

/** Todo lo que una cara de la tienda necesita para funcionar. */
export interface Contexto {
  db: DatabaseSync;
  sesiones: Sesiones;
  registro: Registro;
  secretoBanco: string;
  ahora: () => number;
}

/** Las seis decisiones de seguridad. Cada cara las resuelve a su manera. */
export interface Decisiones {
  buscar(ctx: Contexto, texto: string): Producto[];
  verPedido(ctx: Contexto, usuario: Usuario, pedidoId: number): Pedido;
  calcularTotal(ctx: Contexto, lineas: LineaPedida[]): number;
  descuento(ctx: Contexto, codigo: string): number;
  acceder(ctx: Contexto, correo: string, clave: string, ip: string): Usuario;
  comprobarAviso(ctx: Contexto, aviso: AvisoBanco): void;
  limpiarResena(ctx: Contexto, texto: string): string;
}

export interface Resena {
  id: number;
  autor: string;
  texto: string;
}

export interface AvisoBanco {
  cuerpoOriginal: string;
  firma: string | undefined;
  marcaDeTiempo: string | undefined;
}

/** Error pensado para enseñarse al cliente: nunca lleva detalles internos. */
export class ErrorDeTienda extends Error {
  constructor(
    readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}
