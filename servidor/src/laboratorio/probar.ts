import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import express from 'express';
import { registroEnMemoria } from '../registro';
import { crearContexto, crearTienda } from '../tienda';
import type { Cara } from '../tipos';
import type { Caso, Pedir } from './casos';

export interface Paso {
  explicacion: string;
  peticion: string;
  envio?: unknown;
  estado: number;
  respuesta: unknown;
}

export interface Resultado {
  cara: Cara;
  abierta: boolean;
  conclusion: string;
  pasos: Paso[];
  anotado: string[];
}

/** Cada prueba estrena una tienda recién abierta, así una no puede influir en la siguiente. */
export async function probar(caso: Caso, cara: Cara): Promise<Resultado> {
  const registro = registroEnMemoria();
  const servidor = createServer(express().use(crearTienda(cara, crearContexto(registro))));
  await new Promise<void>((listo) => servidor.listen(0, '127.0.0.1', listo));
  const raiz = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  const pasos: Paso[] = [];

  const pedir: Pedir = async (explicacion, metodo, ruta, { cuerpo, sesion } = {}) => {
    const respuesta = await fetch(raiz + ruta, {
      method: metodo,
      headers: {
        ...(cuerpo ? { 'content-type': 'application/json' } : {}),
        ...(sesion ? { authorization: `Bearer ${sesion}` } : {}),
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    const recibido = await respuesta.json();
    pasos.push({
      explicacion,
      peticion: `${metodo} ${decodeURIComponent(ruta)}`,
      envio: cuerpo,
      estado: respuesta.status,
      respuesta: recibido,
    });
    return { estado: respuesta.status, cuerpo: recibido };
  };

  try {
    const veredicto = await caso.probar(pedir);
    const anotado = [...new Set(registro.sucesos.map((s) => s.evento).filter((e) => e !== 'peticion'))];
    return { cara, ...veredicto, pasos, anotado };
  } finally {
    servidor.close();
    servidor.closeAllConnections();
  }
}

/** Lee el código real del proyecto: lo que se enseña en pantalla es lo que se ejecuta. */
export function codigoDe(caso: Caso, cara: Cara): string {
  const archivo = readFileSync(join(__dirname, '..', 'caras', cara, caso.archivo), 'utf8');
  return /\/\/ #region fallo\r?\n([\s\S]*?)\/\/ #endregion/.exec(archivo)?.[1]?.trimEnd() ?? '';
}
