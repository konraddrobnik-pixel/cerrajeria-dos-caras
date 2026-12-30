import type { Decisiones } from '../../tipos';
import { acceder } from './acceso';
import { buscar } from './busqueda';
import { calcularTotal } from './compra';
import { descuento } from './cupon';
import { limpiarResena } from './resenas';
import { comprobarAviso } from './pago';
import { verPedido } from './pedidos';

export const vulnerable: Decisiones = { acceder, buscar, calcularTotal, comprobarAviso, descuento, limpiarResena, verPedido };
