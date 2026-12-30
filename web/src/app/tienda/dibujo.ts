import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Los dibujos del catálogo, hechos para este proyecto. */
@Component({
  selector: 'app-dibujo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 160 130" aria-hidden="true">
      @switch (de()) {
        @case ('candado') {
          <path class="acero" d="M56 62V42a24 24 0 0 1 48 0v20" /><rect class="laton" x="42" y="58" width="76" height="58" rx="6" />
          <path class="hueco" d="M80 78a7 7 0 0 1 4 13l3 12H73l3-12a7 7 0 0 1 4-13z" />
        }
        @case ('cerradura') {
          <rect class="verde" x="34" y="24" width="78" height="86" rx="4" /><path class="laton" d="M112 34h16v10h-16zM112 52h16v10h-16zM112 70h16v10h-16zM112 88h16v10h-16z" />
          <circle class="laton" cx="70" cy="58" r="17" /><path class="hueco" d="M67 48h6v20h-6z" /><path class="laton" d="M46 88h52v9H46z" />
        }
        @case ('forja') {
          <path class="hierro" d="M42 40a22 22 0 1 1-1 44 22 22 0 0 1 1-44zm0 12a10 10 0 1 0 0 20 10 10 0 0 0 0-20z" fill-rule="evenodd" />
          <path class="hierro" d="M62 57h82v10H62zM118 66h10v24h-10zM132 66h10v32h-10z" />
        }
        @case ('bombin') {
          <path class="laton" d="M38 34h84v32H94v34a14 14 0 0 1-28 0V66H38z" /><circle class="hueco" cx="80" cy="50" r="9" /><path class="linea" d="M80 42v16M52 34v32M108 34v32" />
        }
        @case ('combinacion') {
          <path class="acero" d="M60 50V38a20 20 0 0 1 40 0v12" /><rect class="verde" x="44" y="48" width="72" height="68" rx="10" />
          <path class="claro" d="M54 62h52v9H54zM54 75h52v9H54zM54 88h52v9H54zM54 101h52v7H54z" /><path class="linea" d="M80 62v46" />
        }
        @case ('antirrobo') {
          <path class="acero" d="M50 90V48a30 30 0 0 1 60 0v42" /><rect class="verde" x="28" y="88" width="104" height="22" rx="11" /><circle class="laton" cx="80" cy="99" r="7" />
        }
        @case ('pestillo') {
          <rect class="verde" x="26" y="46" width="66" height="42" rx="4" /><rect class="verde" x="112" y="46" width="22" height="42" rx="4" /><rect class="laton" x="36" y="60" width="92" height="14" rx="7" /><path class="laton" d="M60 42h12v24H60z" />
        }
        @case ('manojo') {
          <circle class="aro" cx="80" cy="46" r="28" /><path class="laton" d="M52 66h14v26h8v6h-8v8h-14z" /><path class="hierro" d="M74 74h13v36H74zM87 92h9v6h-9z" /><rect class="verde" x="98" y="62" width="24" height="34" rx="4" /><circle class="claro" cx="110" cy="70" r="3" />
        }
      }
    </svg>
  `,
  styles: `
    :host { display: block; }
    svg { display: block; width: 100%; }
    .laton { fill: var(--laton); } .verde { fill: var(--esmalte); } .hierro { fill: #33423e; } .claro { fill: var(--zinc-claro); }
    .hueco { fill: var(--tinta); }
    .acero, .aro { fill: none; stroke: #8a9893; stroke-width: 11; } .aro { stroke-width: 6; }
    .linea { fill: none; stroke: var(--tinta); stroke-width: 2.5; }
  `,
})
export class Dibujo {
  readonly de = input.required<string>();
}
