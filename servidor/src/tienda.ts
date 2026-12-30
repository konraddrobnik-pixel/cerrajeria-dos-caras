import { randomBytes, randomUUID } from 'node:crypto';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import { z } from 'zod';
import { crearBase } from './base';
import { segura } from './caras/segura';
import { vulnerable } from './caras/vulnerable';
import { firmar } from './firma';
import type { Registro } from './registro';
import { Sesiones } from './sesiones';
import { ErrorDeTienda, type Cara, type Contexto, type Pedido, type Usuario } from './tipos';

const CARAS = { vulnerable, segura };

const Acceso = z.object({ correo: z.string().max(200), clave: z.string().max(200) });
const Compra = z.object({
  direccion: z.string().trim().min(3).max(200),
  cupon: z.string().trim().max(40).optional(),
  lineas: z
    .array(
      z.object({
        productoId: z.number().int().positive(),
        cantidad: z.number().int().min(1).max(20),
        precio: z.number().int().min(0).optional(),
      }),
    )
    .min(1)
    .max(30),
});
const Aviso = z.object({ pedidoId: z.number().int(), estado: z.literal('pagado') });
const Resena = z.object({ autor: z.string().trim().min(1).max(40), texto: z.string().trim().min(1).max(400) });

export function crearContexto(registro: Registro, ahora: () => number = Date.now): Contexto {
  return {
    db: crearBase(),
    sesiones: new Sesiones(ahora),
    registro,
    secretoBanco: randomBytes(32).toString('hex'), // nuevo en cada arranque: no hay secretos en el código
    ahora,
  };
}

/** Las rutas son idénticas en las dos caras. Solo cambian las seis decisiones de seguridad. */
export function crearTienda(cara: Cara, ctx: Contexto): Router {
  const decidir = CARAS[cara];
  const rutas = express.Router();

  rutas.use(
    express.json({
      limit: '20kb',
      verify: (req, _res, cuerpo) => {
        (req as Request & { original?: string }).original = cuerpo.toString('utf8');
      },
    }),
  );

  rutas.use((req, res, next) => {
    res.on('finish', () =>
      ctx.registro.anotar({
        evento: 'peticion',
        ip: req.ip,
        metodo: req.method,
        ruta: req.originalUrl.slice(0, 500),
        estado: res.statusCode,
      }),
    );
    next();
  });

  const exigirSesion = (req: Request): Usuario => {
    const usuario = ctx.sesiones.buscar(req.get('authorization')?.replace(/^Bearer /, ''));
    if (!usuario) throw new ErrorDeTienda(401, 'Entra en tu cuenta para continuar.');
    return usuario;
  };

  const marcarPagado = (cuerpo: string, firma?: string, marcaDeTiempo?: string): void => {
    decidir.comprobarAviso(ctx, { cuerpoOriginal: cuerpo, firma, marcaDeTiempo });
    const { pedidoId } = Aviso.parse(JSON.parse(cuerpo));
    ctx.db.prepare("UPDATE pedidos SET estado = 'pagado' WHERE id = ?").run(pedidoId);
  };

  rutas.get('/productos', (req, res) => {
    res.json(decidir.buscar(ctx, String(req.query.q ?? '').slice(0, 200)));
  });

  rutas.post('/acceso', (req, res) => {
    const { correo, clave } = Acceso.parse(req.body);
    const usuario = decidir.acceder(ctx, correo, clave, req.ip ?? '');
    res.json({ nombre: usuario.nombre, sesion: ctx.sesiones.abrir(usuario) });
  });

  rutas.get('/pedidos', (req, res) => {
    const usuario = exigirSesion(req);
    res.json(ctx.db.prepare('SELECT * FROM pedidos WHERE usuarioId = ? ORDER BY id DESC').all(usuario.id));
  });

  rutas.get('/pedidos/:id', (req, res) => {
    res.json(decidir.verPedido(ctx, exigirSesion(req), Number(req.params.id)));
  });

  rutas.post('/pedidos', (req, res) => {
    const usuario = exigirSesion(req);
    const { direccion, lineas, cupon } = Compra.parse(req.body);
    const bruto = decidir.calcularTotal(ctx, lineas);
    const rebaja = cupon ? decidir.descuento(ctx, cupon) : 0;
    const total = Math.round(bruto * (1 - rebaja / 100));

    const nombreDe = ctx.db.prepare('SELECT nombre FROM productos WHERE id = ?');
    const detalle = lineas
      .map((l) => `${l.cantidad} × ${(nombreDe.get(l.productoId) as { nombre?: string } | undefined)?.nombre ?? '?'}`)
      .join(', ');
    const { lastInsertRowid } = ctx.db
      .prepare("INSERT INTO pedidos (usuarioId, direccion, total, estado, detalle) VALUES (?, ?, ?, 'pendiente', ?)")
      .run(usuario.id, direccion, total, detalle);
    res.status(201).json({ id: Number(lastInsertRowid), total, rebaja, estado: 'pendiente', detalle });
  });

  // Donde el banco avisa de que un pedido se ha cobrado.
  rutas.post('/pagos/aviso', (req, res) => {
    marcarPagado((req as Request & { original?: string }).original ?? '', req.get('x-firma'), req.get('x-marca'));
    res.json({ recibido: true });
  });

  // Banco de mentira: cobra un pedido propio y manda el aviso firmado, como haría uno real.
  rutas.post('/banco/cobrar/:id', (req, res) => {
    const usuario = exigirSesion(req);
    const pedido = ctx.db
      .prepare('SELECT * FROM pedidos WHERE id = ? AND usuarioId = ?')
      .get(Number(req.params.id), usuario.id) as Pedido | undefined;
    if (!pedido) throw new ErrorDeTienda(404, 'No existe ese pedido.');
    const cuerpo = JSON.stringify({ pedidoId: pedido.id, estado: 'pagado' });
    const marca = String(ctx.ahora());
    marcarPagado(cuerpo, firmar(ctx.secretoBanco, marca, cuerpo), marca);
    res.json({ estado: 'pagado' });
  });

  // Reseñas de un producto: cualquiera puede leerlas y dejar la suya.
  rutas.get('/productos/:id/resenas', (req, res) => {
    res.json(ctx.db.prepare('SELECT id, autor, texto FROM resenas WHERE productoId = ? ORDER BY id').all(Number(req.params.id)));
  });

  rutas.post('/productos/:id/resenas', (req, res) => {
    const { autor, texto } = Resena.parse(req.body);
    const limpio = decidir.limpiarResena(ctx, texto);
    const { lastInsertRowid } = ctx.db
      .prepare('INSERT INTO resenas (productoId, autor, texto) VALUES (?, ?, ?)')
      .run(Number(req.params.id), autor, limpio);
    res.status(201).json({ id: Number(lastInsertRowid), autor, texto: limpio });
  });

  rutas.use((_req, res) => {
    res.status(404).json({ error: 'No existe esa dirección.' });
  });

  rutas.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof ErrorDeTienda) {
      res.status(error.estado).json({ error: error.message });
      return;
    }
    if (error instanceof z.ZodError || (error as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Los datos enviados no son correctos.' });
      return;
    }
    // Al cliente solo le llega una referencia. El detalle se queda en el registro.
    const referencia = randomUUID().slice(0, 8);
    ctx.registro.anotar({ evento: 'error_interno', referencia, motivo: String(error).slice(0, 300) });
    res.status(500).json({ error: 'Algo ha fallado por nuestra parte.', referencia });
  });

  return rutas;
}
