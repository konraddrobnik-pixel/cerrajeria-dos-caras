import { ChangeDetectionStrategy, Component } from '@angular/core';
import { entorno } from '../entorno/entorno';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <div class="ancho">
        <a class="marca" routerLink="/">Cerrajería Dos Caras</a>
        <nav aria-label="Principal">
          <a routerLink="/" routerLinkActive="aqui" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }">Laboratorio</a>
          @if (!demostracion) {
            <a routerLink="/tienda" routerLinkActive="aqui" ariaCurrentWhenActive="page">Tienda</a>
          }
        </nav>
      </div>
    </header>
    <main><router-outlet /></main>
    <footer class="ancho">
      <p>Proyecto personal de aprendizaje. La tienda, sus clientes y sus direcciones son inventados. Una de las dos caras es insegura a propósito, así que solo funciona en local.@if (demostracion) { Aquí no hay ninguna tienda en marcha, solo los resultados. }</p>
    </footer>
  `,
  styles: `
    header { background: var(--esmalte-hondo); color: #fff; }
    header > div { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: .25rem 2rem; padding-block: .8rem; }
    a { color: inherit; text-decoration: none; }
    .marca { font: 700 1.35rem/1 var(--rotulo); color: var(--laton-claro); }
    nav { display: flex; gap: 1.5rem; }
    nav a { padding: .35rem 0; border-bottom: 3px solid transparent; }
    nav a:hover, nav .aqui { border-color: var(--laton); }
    main { min-height: 75vh; }
    footer { padding-block: 2.5rem; color: var(--tinta-suave); font-size: .95rem; }
    footer p { max-width: 65ch; }
  `,
})
export class App {
  protected readonly demostracion = entorno.demostracion;
}
