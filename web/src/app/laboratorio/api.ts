import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, shareReplay } from 'rxjs';
import { entorno } from '../../entorno/entorno';

export type Cara = 'vulnerable' | 'segura';

export interface Caso {
  id: string;
  archivo: string;
  nombre: string;
  categoria: string;
  cwe: string;
  gravedad: string;
  resumen: string;
  comparacion: string;
  consecuencia: string;
  arreglo: string;
  codigo: Record<Cara, string>;
}

export interface Paso {
  explicacion: string;
  peticion: string;
  envio?: unknown;
  estado: number;
  respuesta: unknown;
}

export interface Resultado {
  abierta: boolean;
  conclusion: string;
  pasos: Paso[];
  anotado: string[];
}

@Injectable({ providedIn: 'root' })
export class LaboratorioApi {
  private readonly http = inject(HttpClient);

  /** En la demostración publicada no hay servidor: se leen ataques reales grabados antes. */
  private readonly grabacion = this.http
    .get<{ casos: Caso[]; resultados: Record<string, Record<Cara, Resultado>> }>('laboratorio.json')
    .pipe(shareReplay(1));

  casos(): Observable<Caso[]> {
    if (entorno.demostracion) return this.grabacion.pipe(map((g) => g.casos));
    return this.http.get<Caso[]>('/api/laboratorio');
  }

  probar(id: string): Observable<Record<Cara, Resultado>> {
    if (entorno.demostracion) return this.grabacion.pipe(map((g) => g.resultados[id]));
    return this.http.post<Record<Cara, Resultado>>(`/api/laboratorio/${id}`, null);
  }
}
