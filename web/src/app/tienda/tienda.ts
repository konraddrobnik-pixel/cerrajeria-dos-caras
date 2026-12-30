import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Cara } from '../laboratorio/api';
import { Pedido, Producto, TiendaApi } from './api';
import { Dibujo } from './dibujo';

@Component({
  selector: 'app-tienda',
  imports: [FormsModule, Dibujo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './tienda.html',
  styleUrl: './tienda.css',
})
export class Tienda {
  private readonly api = inject(TiendaApi);

  protected readonly cara = signal<Cara>('segura');
  protected readonly productos = signal<Producto[]>([]);
  protected readonly cesta = signal<{ producto: Producto; cantidad: number }[]>([]);
  protected readonly cuenta = signal<{ nombre: string; sesion: string } | null>(null);
  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly aviso = signal('');
  protected readonly fallo = signal('');
  protected readonly ocupado = signal(false);
  protected readonly total = computed(() => this.cesta().reduce((s, l) => s + l.producto.precio * l.cantidad, 0));

  protected texto = '';
  protected correo = 'ana@ejemplo.test';
  protected clave = '';
  protected direccion = '';
  protected cupon = '';

  constructor() {
    void this.buscar();
  }

  protected euros(centimos: number): string {
    return (centimos / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
  }

  protected cambiarDe(cara: Cara): void {
    this.cara.set(cara);
    this.cuenta.set(null);
    this.cesta.set([]);
    this.pedidos.set([]);
    this.texto = '';
    void this.buscar();
  }

  protected buscar(): Promise<void> {
    return this.hacer(async () => this.productos.set(await this.api.buscar(this.cara(), this.texto)));
  }

  protected echar(producto: Producto): void {
    this.cesta.update((lineas) =>
      lineas.some((l) => l.producto.id === producto.id)
        ? lineas.map((l) => (l.producto.id === producto.id ? { ...l, cantidad: Math.min(20, l.cantidad + 1) } : l))
        : [...lineas, { producto, cantidad: 1 }],
    );
    this.aviso.set(`${producto.nombre} está en la cesta.`);
  }

  protected quitar(id: number): void {
    this.cesta.update((lineas) => lineas.filter((l) => l.producto.id !== id));
  }

  protected entrar(): Promise<void> {
    return this.hacer(async () => {
      this.cuenta.set(await this.api.entrar(this.cara(), this.correo, this.clave));
      this.clave = '';
      await this.cargarPedidos();
    });
  }

  protected salir(): void {
    this.cuenta.set(null);
    this.pedidos.set([]);
  }

  protected comprar(): Promise<void> {
    return this.hacer(async () => {
      const pedido = await this.api.comprar(this.cara(), this.cuenta()!.sesion, {
        direccion: this.direccion,
        cupon: this.cupon.trim() || undefined,
        lineas: this.cesta().map(({ producto, cantidad }) => ({ productoId: producto.id, cantidad, precio: producto.precio })),
      });
      this.cesta.set([]);
      this.cupon = '';
      await this.cargarPedidos();
      this.aviso.set(`Pedido ${pedido.id} hecho. Total: ${this.euros(pedido.total)}.`);
    });
  }

  protected pagar(id: number): Promise<void> {
    return this.hacer(async () => {
      await this.api.pagar(this.cara(), this.cuenta()!.sesion, id);
      await this.cargarPedidos();
      this.aviso.set(`Pedido ${id} pagado.`);
    });
  }

  private async cargarPedidos(): Promise<void> {
    this.pedidos.set(await this.api.pedidos(this.cara(), this.cuenta()!.sesion));
  }

  private async hacer(tarea: () => Promise<void>): Promise<void> {
    this.ocupado.set(true);
    this.fallo.set('');
    this.aviso.set('');
    try {
      await tarea();
    } catch (error) {
      this.fallo.set((error as Error).message);
    } finally {
      this.ocupado.set(false);
    }
  }
}
