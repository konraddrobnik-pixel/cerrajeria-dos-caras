import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { Cara } from '../laboratorio/api';

export interface Producto { id: number; nombre: string; tipo: string; descripcion: string; precio: number; dibujo: string; }
export interface Pedido { id: number; total: number; estado: 'pendiente' | 'pagado'; detalle: string; }
export interface Compra { direccion: string; cupon?: string; lineas: { productoId: number; cantidad: number; precio: number }[]; }

@Injectable({ providedIn: 'root' })
export class TiendaApi {
  private readonly http = inject(HttpClient);

  private cabeceras(sesion: string) {
    return { headers: { authorization: `Bearer ${sesion}` } };
  }

  /** Convierte la respuesta en promesa y se queda con el mensaje que manda la tienda. */
  private async pedir<T>(respuesta: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(respuesta);
    } catch (error) {
      const mensaje = error instanceof HttpErrorResponse ? error.error?.error : undefined;
      throw new Error(mensaje ?? 'La tienda no responde. Comprueba que el servidor sigue en marcha.');
    }
  }

  buscar(cara: Cara, q: string) {
    return this.pedir(this.http.get<Producto[]>(`/api/${cara}/productos`, { params: { q } }));
  }
  entrar(cara: Cara, correo: string, clave: string) {
    return this.pedir(this.http.post<{ nombre: string; sesion: string }>(`/api/${cara}/acceso`, { correo, clave }));
  }
  pedidos(cara: Cara, sesion: string) {
    return this.pedir(this.http.get<Pedido[]>(`/api/${cara}/pedidos`, this.cabeceras(sesion)));
  }
  comprar(cara: Cara, sesion: string, compra: Compra) {
    return this.pedir(this.http.post<Pedido>(`/api/${cara}/pedidos`, compra, this.cabeceras(sesion)));
  }
  pagar(cara: Cara, sesion: string, id: number) {
    return this.pedir(this.http.post<unknown>(`/api/${cara}/banco/cobrar/${id}`, null, this.cabeceras(sesion)));
  }
}
