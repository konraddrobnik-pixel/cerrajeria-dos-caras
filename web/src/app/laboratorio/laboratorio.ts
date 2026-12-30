import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { entorno } from '../../entorno/entorno';
import { Cara, LaboratorioApi, Resultado } from './api';
import { Puerta } from './puerta';

/** Lo que baja cada diente de la llave. */
const DIENTES = [64, 100, 48, 82, 40, 70, 56];

@Component({
  selector: 'app-laboratorio',
  imports: [Puerta],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="portada">
      <div class="ancho">
        <h1>La misma tienda, dos veces.</h1>
        <p class="entrada">
          Una cerrajería con muy mala seguridad y, al lado, la misma cerrajería bien hecha.
          Siete ataques, los mismos para las dos. Elige un diente de la llave y pruébalo.
        </p>
        @if (demostracion) {
          <p class="grabado">Esto es una demostración: verás ataques reales, grabados al publicar esta página. Para lanzarlos en directo, descarga el proyecto.</p>
        }

        <div class="llave">
          <svg class="cabeza" viewBox="0 0 150 120" aria-hidden="true">
            <path d="M100 30h50v34.2h-50z" /><circle class="disco" cx="58" cy="60" r="57" /><circle cx="42" cy="60" r="21" />
          </svg>
          <div class="cana">
            <div class="dientes" role="group" aria-label="Los fallos">
              @for (caso of casos(); track caso.id; let i = $index) {
                <button
                  type="button"
                  [attr.aria-pressed]="caso.id === actual()?.id"
                  [class.probado]="resultados()[caso.id]"
                  [style.--alto.%]="dientes[i]"
                  [attr.aria-label]="i + 1 + '. ' + caso.nombre + (resultados()[caso.id] ? ' (probado)' : '')"
                  (click)="elegido.set(caso.id)"
                ><span>{{ i + 1 }}</span></button>
              }
            </div>
          </div>
        </div>
        <p class="cuenta" role="status">{{ marcador() }}</p>
      </div>
    </section>

    @if (actual(); as caso) {
      <section class="ancho caso">
        <div class="ficha">
          <div>
            <h2>{{ caso.nombre }}</h2>
            <p class="resumen">{{ caso.resumen }}</p>
            <p>{{ caso.comparacion }}</p>
            <button type="button" class="boton laton" [disabled]="probando()" (click)="probar(caso.id)">
              {{ probando() ? 'Probando…' : demostracion ? 'Ver el ataque en las dos tiendas' : resultados()[caso.id] ? 'Repetir la prueba' : 'Probar en las dos tiendas' }}
            </button>
          </div>
          <dl>
            <div><dt>Gravedad</dt><dd>{{ caso.gravedad }}</dd></div>
            <div><dt>OWASP 2025</dt><dd lang="en">{{ caso.categoria }}</dd></div>
            <div><dt>Debilidad</dt><dd>{{ caso.cwe }}</dd></div>
          </dl>
        </div>

        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }

        <div class="puertas">
          <app-puerta cara="vulnerable" [archivo]="caso.archivo" [codigo]="caso.codigo.vulnerable" [resultado]="resultados()[caso.id]?.vulnerable" />
          <app-puerta cara="segura" [archivo]="caso.archivo" [codigo]="caso.codigo.segura" [resultado]="resultados()[caso.id]?.segura" />
        </div>

        <div class="lecciones">
          <div><h3>Qué pasaría en una tienda real</h3><p>{{ caso.consecuencia }}</p></div>
          <div><h3>Cómo se arregla</h3><p>{{ caso.arreglo }}</p></div>
        </div>

        @if (siguiente(); as s) {
          <button type="button" class="boton liso" (click)="elegido.set(s.id)">Siguiente: {{ s.nombre.toLowerCase() }}</button>
        }
      </section>
    }
  `,
  styles: `
    .portada { background: var(--esmalte); color: #fff; padding-block: clamp(2rem, 5vw, 3.75rem) 1.5rem; }
    h1 { font-size: clamp(2.8rem, 8vw, 5.25rem); line-height: .95; }
    .entrada { max-width: 58ch; margin-top: 1rem; font-size: 1.15rem; color: #dfeae6; }
    .grabado { max-width: 62ch; margin-top: .9rem; color: var(--laton-claro); }
    .llave { display: flex; align-items: flex-start; margin-top: clamp(1.75rem, 4vw, 2.75rem); --alto-llave: clamp(6rem, 16vw, 9.5rem); }
    .cabeza { flex: none; height: var(--alto-llave); fill: var(--laton); margin-right: -1px; }
    .cabeza circle:not(.disco) { fill: var(--esmalte); }
    .cana { flex: 1; min-width: 0; height: var(--alto-llave); padding-top: calc(var(--alto-llave) * .25); }
    .dientes { display: grid; grid-template-columns: repeat(7, 1fr); height: 100%; position: relative; padding-right: clamp(.75rem, 4vw, 3rem); }
    .dientes::before { content: ''; position: absolute; inset: 0 0 auto; height: calc(var(--alto-llave) * .285); background: var(--laton); clip-path: polygon(0 0, calc(100% - 2rem) 0, 100% 50%, calc(100% - 2rem) 100%, 0 100%); }
    .dientes button { position: relative; border: 0; padding: 0; background: none; display: flex; align-items: flex-start; }
    .dientes button::before { content: ''; position: absolute; inset: 0; bottom: auto; height: var(--alto); background: var(--laton); clip-path: polygon(0 0, 100% 0, 100% 38%, 78% 100%, 22% 100%, 0 38%); transition: background .2s; }
    .dientes span { position: relative; width: 100%; text-align: center; padding-top: calc(var(--alto-llave) * .04); font: 700 clamp(1.3rem, 4vw, 2.1rem)/1 var(--rotulo); color: var(--tinta); }
    .dientes button:hover::before { background: var(--laton-claro); }
    .dientes [aria-pressed='true']::before { background: #fff; }
    .dientes .probado span::after { content: ''; display: block; width: .5rem; height: .5rem; margin: .25rem auto 0; border-radius: 50%; background: var(--esmalte); }
    .cuenta { margin-top: .75rem; color: #dfeae6; }
    .caso { padding-block: clamp(2rem, 5vw, 3.5rem) 1rem; }
    .ficha { display: grid; grid-template-columns: minmax(0, 1fr) minmax(14rem, 19rem); gap: 2rem 4rem; }
    h2 { font-size: clamp(2.1rem, 5vw, 3.2rem); }
    .resumen { font-size: 1.25rem; font-weight: 500; margin: .9rem 0 .5rem; }
    .ficha p { max-width: 62ch; }
    .ficha .boton { margin-top: 1.4rem; }
    dl { align-self: start; border-top: 3px solid var(--tinta); }
    dl div { padding: .6rem 0; border-bottom: 1px solid var(--zinc-linea); }
    dt { font-size: .92rem; color: var(--tinta-suave); }
    dd { font-weight: 600; }
    .puertas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; margin-top: 2.25rem; }
    .lecciones { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.5rem; margin-block: 2.25rem 2rem; }
    .lecciones h3 { font-size: 1.5rem; margin-bottom: .4rem; }
    .error { margin-top: 1.25rem; color: var(--oxido); font-weight: 600; }
    @media (max-width: 52rem) { .ficha, .puertas, .lecciones { grid-template-columns: minmax(0, 1fr); } }
  `,
})
export class Laboratorio {
  private readonly api = inject(LaboratorioApi);

  protected readonly dientes = DIENTES;
  protected readonly demostracion = entorno.demostracion;
  protected readonly casos = toSignal(this.api.casos(), { initialValue: [] });
  protected readonly elegido = signal<string | null>(null);
  protected readonly probando = signal(false);
  protected readonly error = signal('');
  protected readonly resultados = signal<Record<string, Record<Cara, Resultado> | undefined>>({});

  protected readonly actual = computed(() => this.casos().find((c) => c.id === this.elegido()) ?? this.casos()[0]);
  protected readonly siguiente = computed(() => {
    const casos = this.casos();
    return casos[casos.findIndex((c) => c.id === this.actual()?.id) + 1];
  });
  protected readonly marcador = computed(() => {
    const hechas = Object.values(this.resultados()).filter((r) => !!r);
    if (!hechas.length) return 'Ninguna prueba hecha todavía.';
    const entradas = (cara: Cara) => hechas.filter((r) => r[cara].abierta).length;
    return `${hechas.length} de ${this.casos().length} probados. Han entrado en la vulnerable: ${entradas('vulnerable')}. En la segura: ${entradas('segura')}.`;
  });

  protected async probar(id: string): Promise<void> {
    this.probando.set(true);
    this.error.set('');
    try {
      const resultado = await firstValueFrom(this.api.probar(id));
      this.resultados.update((r) => ({ ...r, [id]: resultado }));
    } catch {
      this.error.set('No se ha podido hacer la prueba. Comprueba que el servidor sigue en marcha.');
    } finally {
      this.probando.set(false);
    }
  }
}
