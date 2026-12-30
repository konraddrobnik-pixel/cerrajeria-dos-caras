import express from 'express';
import request from 'supertest';
import { CLIENTES } from '../src/base';
import { firmar } from '../src/firma';
import { registroEnMemoria } from '../src/registro';
import { crearContexto, crearTienda } from '../src/tienda';

const MINUTO = 60_000;

/** Una tienda segura recién abierta, con un reloj que se puede adelantar. */
function abrirTienda() {
  let hora = Date.parse('2026-12-30T10:00:00Z');
  const registro = registroEnMemoria();
  const ctx = crearContexto(registro, () => hora);
  const app = express().use(crearTienda('segura', ctx));
  return {
    ctx,
    registro,
    pedir: request(app),
    adelantar: (ms: number) => void (hora += ms),
    entrar: async (quien: keyof typeof CLIENTES = 'ana') => {
      const { body } = await request(app).post('/acceso').send(CLIENTES[quien]).expect(200);
      return { authorization: `Bearer ${body.sesion}` };
    },
  };
}

const compra = { direccion: 'Calle del Olmo 3', lineas: [{ productoId: 1, cantidad: 2 }] };

describe('lo que un cliente normal necesita sigue funcionando', () => {
  test('buscar sin distinguir mayúsculas y sin tropezar con comillas o comodines', async () => {
    const { pedir } = abrirTienda();
    expect((await pedir.get('/productos').query({ q: 'SERENO' })).body).toHaveLength(1);
    expect((await pedir.get('/productos').query({ q: "l'ampolla" }).expect(200)).body).toEqual([]);
    expect((await pedir.get('/productos').query({ q: '%' })).body).toEqual([]);
  });

  test('comprar, usar un cupón vigente y pagar', async () => {
    const { pedir, entrar } = abrirTienda();
    const sesion = await entrar();
    const { body } = await pedir.post('/pedidos').set(sesion).send({ ...compra, cupon: 'BIENVENIDA' }).expect(201);
    expect(body).toMatchObject({ total: 3402, rebaja: 10, estado: 'pendiente' });

    await pedir.post(`/banco/cobrar/${body.id}`).set(sesion).expect(200);
    expect((await pedir.get(`/pedidos/${body.id}`).set(sesion)).body.estado).toBe('pagado');
  });
});

describe('avisos de pago', () => {
  const cuerpo = JSON.stringify({ pedidoId: 1001, estado: 'pagado' });
  const avisar = (tienda: ReturnType<typeof abrirTienda>, firma: string, marca: string, texto = cuerpo) =>
    tienda.pedir.post('/pagos/aviso').set({ 'content-type': 'application/json', 'x-firma': firma, 'x-marca': marca }).send(texto);

  test('acepta uno bien firmado', async () => {
    const tienda = abrirTienda();
    const marca = String(tienda.ctx.ahora());
    await avisar(tienda, firmar(tienda.ctx.secretoBanco, marca, cuerpo), marca).expect(200);
  });

  test('rechaza un cuerpo cambiado después de firmar', async () => {
    const tienda = abrirTienda();
    const marca = String(tienda.ctx.ahora());
    const firma = firmar(tienda.ctx.secretoBanco, marca, cuerpo);
    await avisar(tienda, firma, marca, cuerpo.replace('1001', '1002')).expect(401);
  });

  test('rechaza un aviso auténtico pero reenviado más tarde', async () => {
    const tienda = abrirTienda();
    const marca = String(tienda.ctx.ahora());
    const firma = firmar(tienda.ctx.secretoBanco, marca, cuerpo);
    tienda.adelantar(6 * MINUTO);
    await avisar(tienda, firma, marca).expect(401);
  });
});

describe('acceso', () => {
  test('responde lo mismo exista o no el correo', async () => {
    const { pedir } = abrirTienda();
    const existe = await pedir.post('/acceso').send({ correo: CLIENTES.ana.correo, clave: 'mala' });
    const noExiste = await pedir.post('/acceso').send({ correo: 'nadie@ejemplo.test', clave: 'mala' });
    expect([noExiste.status, noExiste.body]).toEqual([existe.status, existe.body]);
  });

  test('el bloqueo termina a los quince minutos', async () => {
    const tienda = abrirTienda();
    for (let i = 0; i < 5; i++) await tienda.pedir.post('/acceso').send({ ...CLIENTES.ana, clave: 'mala' }).expect(401);
    await tienda.pedir.post('/acceso').send(CLIENTES.ana).expect(429);
    tienda.adelantar(16 * MINUTO);
    await tienda.pedir.post('/acceso').send(CLIENTES.ana).expect(200);
  });

  test('la sesión caduca al cabo de una hora', async () => {
    const tienda = abrirTienda();
    const sesion = await tienda.entrar();
    tienda.adelantar(61 * MINUTO);
    await tienda.pedir.get('/pedidos').set(sesion).expect(401);
  });

  test('en el registro nunca aparecen contraseñas ni sesiones', async () => {
    const tienda = abrirTienda();
    const { authorization } = await tienda.entrar();
    const escrito = JSON.stringify(tienda.registro.sucesos);
    expect(escrito).not.toContain(CLIENTES.ana.clave);
    expect(escrito).not.toContain(authorization.replace('Bearer ', ''));
  });
});

describe('reseñas', () => {
  test('escapa las etiquetas de una reseña', async () => {
    const { pedir } = abrirTienda();
    const { body } = await pedir.post('/productos/1/resenas').send({ autor: 'x', texto: 'hola <b>mundo</b>' }).expect(201);
    expect(body.texto).toBe('hola &lt;b&gt;mundo&lt;/b&gt;');
  });
});

describe('datos de entrada', () => {
  test.each([
    ['cantidad negativa', [{ productoId: 1, cantidad: -5 }]],
    ['cantidad con decimales', [{ productoId: 1, cantidad: 0.1 }]],
    ['cesta vacía', []],
    ['producto sin publicar', [{ productoId: 9, cantidad: 1 }]],
  ])('rechaza: %s', async (_nombre, lineas) => {
    const { pedir, entrar } = abrirTienda();
    await pedir.post('/pedidos').set(await entrar()).send({ ...compra, lineas }).expect(400);
  });

  test('un cuerpo ilegible recibe un 400 sin detalles internos', async () => {
    const { pedir } = abrirTienda();
    const { body } = await pedir.post('/acceso').set('content-type', 'application/json').send('{mal').expect(400);
    expect(Object.keys(body)).toEqual(['error']);
  });

  test('nadie cobra ni ve los pedidos de otra persona', async () => {
    const { pedir, entrar } = abrirTienda();
    const ana = await entrar();
    await pedir.get('/pedidos/1002').set(ana).expect(404);
    await pedir.post('/banco/cobrar/1002').set(ana).expect(404);
    await pedir.get('/pedidos/1001').expect(401);
  });
});
