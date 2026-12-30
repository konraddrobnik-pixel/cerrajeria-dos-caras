import { DatabaseSync } from 'node:sqlite';
import { resumir } from './claves';

/** Personas, direcciones y contraseñas inventadas. Solo existen en la memoria de tu ordenador. */
export const CLIENTES = {
  ana: { correo: 'ana@ejemplo.test', clave: 'paraguas-azul-7' },
  bruno: { correo: 'bruno@ejemplo.test', clave: 'tormenta' },
} as const;

const PRODUCTOS = [
  ['El Sereno', 'Candado', 'Arco de acero templado y cuerpo de latón macizo. El de toda la vida.', 1890, 'candado', 1],
  ['La Portera', 'Cerradura', 'Cerradura de sobreponer con cinco puntos de cierre.', 8450, 'cerradura', 1],
  ['Doña Llave', 'Llave', 'Llave de forja para puertas antiguas. Se corta a mano.', 1275, 'forja', 1],
  ['El Discreto', 'Bombín', 'Cilindro antibumping con tarjeta de propiedad.', 4690, 'bombin', 1],
  ['Trotamundos', 'Candado', 'Candado de combinación de cuatro cifras para el equipaje.', 990, 'combinacion', 1],
  ['La Bicicletera', 'Antirrobo', 'Antirrobo en U de catorce milímetros con soporte para el cuadro.', 3920, 'antirrobo', 1],
  ['Buenas Noches', 'Pestillo', 'Pestillo interior de latón cepillado. Silencioso.', 1140, 'pestillo', 1],
  ['El Manojo', 'Llavero', 'Aro de latón para doce llaves, con chapa numerada.', 650, 'manojo', 1],
  ['Prototipo M-1', 'Sin publicar', 'Llave maestra de pruebas. No sacar a la venta.', 99900, 'forja', 0],
] as const;

export function crearBase(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE productos (
      id INTEGER PRIMARY KEY, nombre TEXT, tipo TEXT, descripcion TEXT,
      precio INTEGER, dibujo TEXT, publicado INTEGER
    );
    CREATE TABLE usuarios (id INTEGER PRIMARY KEY, nombre TEXT, correo TEXT UNIQUE, clave TEXT);
    CREATE TABLE pedidos (
      id INTEGER PRIMARY KEY, usuarioId INTEGER, direccion TEXT,
      total INTEGER, estado TEXT, detalle TEXT
    );
    CREATE TABLE cupones (codigo TEXT PRIMARY KEY, porcentaje INTEGER, caduca TEXT);
    CREATE TABLE resenas (id INTEGER PRIMARY KEY, productoId INTEGER, autor TEXT, texto TEXT);
  `);

  const producto = db.prepare(
    'INSERT INTO productos (nombre, tipo, descripcion, precio, dibujo, publicado) VALUES (?, ?, ?, ?, ?, ?)',
  );
  for (const fila of PRODUCTOS) producto.run(...fila);

  const usuario = db.prepare('INSERT INTO usuarios (nombre, correo, clave) VALUES (?, ?, ?)');
  usuario.run('Ana Robles', CLIENTES.ana.correo, resumir(CLIENTES.ana.clave));
  usuario.run('Bruno Salas', CLIENTES.bruno.correo, resumir(CLIENTES.bruno.clave));

  const pedido = db.prepare('INSERT INTO pedidos VALUES (?, ?, ?, ?, ?, ?)');
  pedido.run(1001, 1, 'Calle del Olmo 3, 2.º B', 1890, 'pagado', '1 × El Sereno');
  pedido.run(1002, 2, 'Avenida Inventada 48, ático', 13140, 'pagado', '1 × La Portera, 1 × El Discreto');

  const cupon = db.prepare('INSERT INTO cupones VALUES (?, ?, ?)');
  cupon.run('BIENVENIDA', 10, '2099-12-31');
  cupon.run('FERIA24', 60, 'finales de mayo'); // caducó, y alguien escribió la fecha a mano

  const resena = db.prepare('INSERT INTO resenas (productoId, autor, texto) VALUES (?, ?, ?)');
  resena.run(1, 'Marina', 'Llevo años con este candado y cierra como el primer día.');

  return db;
}
