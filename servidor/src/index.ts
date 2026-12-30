import { join } from 'node:path';
import { crearApp } from './app';
import { registroEnArchivo } from './registro';

const puerto = Number(process.env.PUERTO ?? 4000);
const carpeta = join(__dirname, '..', '..', 'registros');

// Solo escucha en este ordenador: una de las dos tiendas es insegura a propósito.
crearApp((cara) => registroEnArchivo(join(carpeta, `${cara}.jsonl`))).listen(puerto, '127.0.0.1', () => {
  console.log(`\n  Cerrajería Dos Caras, abierta en http://localhost:${puerto}\n`);
});
