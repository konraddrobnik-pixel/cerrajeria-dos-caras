import { Routes } from '@angular/router';
import { entorno } from '../entorno/entorno';
import { Laboratorio } from './laboratorio/laboratorio';

export const routes: Routes = [
  { path: '', component: Laboratorio, title: 'El laboratorio · Cerrajería Dos Caras' },
  // La tienda necesita el servidor, así que no forma parte de la demostración.
  ...(entorno.demostracion
    ? []
    : [
        {
          path: 'tienda',
          loadComponent: () => import('./tienda/tienda').then((m) => m.Tienda),
          title: 'La tienda · Cerrajería Dos Caras',
        },
      ]),
  { path: '**', redirectTo: '' },
];
