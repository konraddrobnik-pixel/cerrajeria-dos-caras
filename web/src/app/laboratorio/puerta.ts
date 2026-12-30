import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Cara, Resultado } from './api';

/** Una de las dos tiendas durante la prueba: qué se le pidió, qué contestó y con qué código. */
@Component({
  selector: 'app-puerta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.abierta]': 'resultado()?.abierta === true', '[class.cerrada]': 'resultado()?.abierta === false' },
  template: `
    <div class="cabecera">
      <h3>{{ cara() === 'vulnerable' ? 'Tienda vulnerable' : 'Tienda segura' }}</h3>
      <svg viewBox="0 0 40 44" aria-hidden="true">
        <path class="arco" d="M11 21v-8a9 9 0 0 1 18 0v8" />
        <rect x="5" y="20" width="30" height="21" rx="3" />
        <path class="ojo" d="M20 27v7" />
      </svg>
    </div>

    <div class="veredicto" aria-live="polite">
      @if (resultado(); as r) {
        <p class="sello">{{ r.abierta ? 'El ataque entra' : 'El ataque no pasa' }}</p>
        <p>{{ r.conclusion }}</p>
      } @else {
        <p class="espera">Todavía sin probar.</p>
      }
    </div>

    @if (resultado(); as r) {
      <ol>
        @for (paso of r.pasos; track $index) {
          <li>
            <details>
              <summary>
                <span>{{ paso.explicacion }}</span>
                <b [class.mal]="paso.estado >= 400">{{ paso.estado }}</b>
              </summary>
              <pre tabindex="0">{{ paso.peticion }}{{ paso.envio ? '\n' + bonito(paso.envio) : '' }}</pre>
              <pre tabindex="0">{{ bonito(paso.respuesta) }}</pre>
            </details>
          </li>
        }
      </ol>
      <p class="registro">
        @if (r.anotado.length) {
          Queda anotado en el registro: @for (a of r.anotado; track a) { <code>{{ a }}</code> }
        } @else if (r.abierta) {
          En el registro no queda ningún aviso. Nadie se entera.
        }
      </p>
    }

    <div class="codigo">
      <p>{{ carpeta() }}</p>
      <pre tabindex="0">@for (linea of lineas(); track $index) {<span [class.nota]="linea.nota">{{ linea.texto }}</span>
}</pre>
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-width: 0; background: var(--zinc-claro); border: 1px solid var(--zinc-linea); border-radius: 6px; overflow: hidden; }
    .cabecera { display: flex; justify-content: space-between; align-items: center; padding: 1rem 1.25rem .75rem; }
    h3 { font-size: 1.6rem; }
    svg { width: 2.3rem; fill: var(--zinc-linea); overflow: visible; transition: fill .3s; }
    .arco, .ojo { fill: none; stroke: var(--zinc-linea); stroke-width: 4.5; transition: stroke .3s, transform .45s cubic-bezier(.3, 1.5, .5, 1); transform-origin: 29px 20px; }
    .ojo { stroke: var(--zinc-claro); stroke-width: 3; stroke-linecap: round; }
    .veredicto { min-height: 6.4rem; padding: .9rem 1.25rem 1.1rem; background: var(--zinc); }
    .veredicto:has(.espera) { min-height: 0; }
    .espera { color: var(--tinta-suave); }
    .sello { font: 700 1.5rem/1.1 var(--rotulo); margin-bottom: .3rem; }
    :host(.abierta) svg { fill: var(--oxido); }
    :host(.abierta) .arco { stroke: var(--oxido); transform: rotate(38deg); }
    :host(.abierta) .veredicto { background: var(--oxido-claro); }
    :host(.abierta) .sello { color: var(--oxido); }
    :host(.cerrada) svg { fill: var(--esmalte); }
    :host(.cerrada) .arco { stroke: var(--esmalte); }
    :host(.cerrada) .veredicto { background: var(--verde-claro); }
    :host(.cerrada) .sello { color: var(--esmalte); }
    ol { list-style: none; padding: .35rem 1.25rem 0; }
    li + li { border-top: 1px solid var(--zinc-linea); }
    summary { display: flex; justify-content: space-between; gap: 1rem; padding: .6rem 0; cursor: pointer; }
    summary::-webkit-details-marker { display: none; }
    summary span::before { content: '+'; display: inline-block; width: 1.1rem; font-weight: 600; }
    details[open] summary span::before { content: '–'; }
    summary b { font: 400 .95rem/1.7 var(--mono); color: var(--esmalte); }
    summary b.mal { color: var(--oxido); }
    pre { font: 400 .84rem/1.6 var(--mono); overflow: auto; max-height: 15rem; padding: .7rem .9rem; margin-bottom: .6rem; background: var(--zinc); border-radius: 4px; tab-size: 2; }
    .registro { padding: .6rem 1.25rem 1.1rem; font-size: .98rem; color: var(--tinta-suave); }
    code { font: 400 .85rem var(--mono); color: var(--tinta); margin-right: .4rem; }
    .codigo { flex: 1; background: var(--esmalte-hondo); color: #e6eeeb; }
    .codigo p { overflow-wrap: anywhere; padding: .75rem 1.25rem 0; font: 400 .84rem var(--mono); color: #a9c4bb; }
    .codigo pre { background: none; margin: 0; padding: .6rem 1.25rem 1.2rem; max-height: none; }
    .codigo pre { white-space: pre-wrap; overflow-wrap: anywhere; }
    .nota { color: var(--laton-claro); }
  `,
})
export class Puerta {
  readonly cara = input.required<Cara>();
  readonly archivo = input.required<string>();
  readonly codigo = input.required<string>();
  readonly resultado = input<Resultado>();

  protected readonly carpeta = computed(() => `servidor/src/caras/${this.cara()}/${this.archivo()}`);
  protected readonly lineas = computed(() =>
    this.codigo()
      .split(/\r?\n/)
      .map((texto) => ({ texto, nota: texto.trimStart().startsWith('//') })),
  );

  protected bonito(valor: unknown): string {
    return JSON.stringify(valor, null, 2);
  }
}
