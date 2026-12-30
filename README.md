# Cerrajería Dos Caras

[Read this in English](README.en.md)

Monté la misma tienda dos veces: una cerrajería ficticia con siete fallos de
seguridad y, al lado, exactamente la misma tienda con los siete corregidos. Un
laboratorio lanza cada ataque contra las dos y enseña qué pasa, con qué código y
por qué.

La idea era entender los fallos de seguridad más comunes viéndolos de verdad: no
leer "esto es inseguro", sino lanzar el ataque, ver cómo entra en la versión mala
y cómo rebota en la buena, con el código de las dos delante para compararlo.

![Los siete ataques entran en la tienda vulnerable y ninguno en la segura](docs/capturas/laboratorio.gif)

## Los siete fallos

Cada uno corresponde a una categoría del OWASP Top 10 (la lista de referencia de
riesgos en aplicaciones web) y a una debilidad concreta del catálogo CWE:

| | Ataque | OWASP Top 10:2025 | Debilidad | Cómo se corrige |
|---|---|---|---|---|
| 1 | Leer el pedido de otra persona | A01 Broken Access Control | CWE-639 | El dueño forma parte de la búsqueda |
| 2 | Dar órdenes a la base de datos desde el buscador | A05 Injection | CWE-89 | Consultas con parámetros |
| 3 | Hacerse pasar por el banco | A08 Software or Data Integrity Failures | CWE-345 | Firma HMAC con marca de tiempo |
| 4 | Ponerse uno mismo el precio | A06 Insecure Design | CWE-602 | El precio lo pone siempre el servidor |
| 5 | Probar contraseñas sin límite | A07 Authentication Failures | CWE-307 | Bloqueo temporal y respuesta uniforme |
| 6 | Colarse por un error mal tratado | A10 Mishandling of Exceptional Conditions | CWE-636 | Ante la duda, se rechaza |
| 7 | Colar un programa en una reseña (XSS) | A05 Injection | CWE-79 | Convertir el texto en inofensivo (escape de HTML) |

El detalle de cada uno, con pruebas y recomendaciones, está en el
[informe de auditoría](docs/informe-de-auditoria.md).

## Ponerlo en marcha

Hace falta [Node.js](https://nodejs.org) 24.15 o posterior (también vale la rama
22, desde la 22.22.3).

```bash
npm run preparar   # instala todo y compila la web
npm start          # http://localhost:4000
```

Hay una cuenta de prueba para la tienda: `ana@ejemplo.test`, con contraseña
`paraguas-azul-7`.

> [!WARNING]
> Una de las dos tiendas es insegura a propósito. El servidor solo escucha en
> `127.0.0.1`. No lo publiques en internet.

## Cómo está hecho

La decisión de diseño de la que estoy más contento es esta: las dos tiendas
comparten exactamente las mismas rutas. Lo único que cambia son siete funciones,
que cumplen el mismo contrato (`Decisiones`, en [`tipos.ts`](servidor/src/tipos.ts)).
Así cada fallo se puede comparar archivo contra archivo, el inseguro al lado del
seguro: [`caras/vulnerable`](servidor/src/caras/vulnerable) y
[`caras/segura`](servidor/src/caras/segura).

```mermaid
flowchart LR
  W[Web · Angular] --> V["/api/vulnerable"]
  W --> S["/api/segura"]
  W --> L["/api/laboratorio"]
  V --> R[Rutas comunes]
  S --> R
  R --> D{Siete decisiones<br>de seguridad}
  D --> CV[caras/vulnerable]
  D --> CS[caras/segura]
  L -->|abre dos tiendas nuevas<br>y lanza el ataque| R
```

Otras cosas que me importaba hacer bien:

- **El laboratorio no simula nada.** Abre una tienda nueva de cada tipo, hace
  peticiones HTTP reales y lee del disco el código que enseña. Lo que ves pasó
  de verdad.
- **No hay secretos en el repositorio.** La clave del banco se genera en cada
  arranque.
- **La tienda segura anota lo que detecta** en `registros/`, sin guardar
  contraseñas ni sesiones.

| Parte | Tecnología |
|---|---|
| Servidor | TypeScript, Node.js, Express, SQLite, Zod |
| Web | Angular |
| Pruebas | Jest, Supertest, Playwright, GitHub Actions |

## Demostración sin servidor

```bash
npm run demo:compilar   # lanza los siete ataques, graba los resultados y compila la página
npm run demo:ver        # http://localhost:4200
```

Es una página estática: enseña lo que ocurrió en ataques reales, pero no contiene
ninguna tienda en marcha. Por eso se puede publicar sin riesgo. GitHub Actions la
vuelve a generar y la publica con cada cambio, si pasan todas las pruebas.

## Pruebas

```bash
npm test                        # pruebas del servidor
npx playwright install chromium # solo la primera vez
npm run web:compilar && npm run demo:compilar
npm run test:e2e                # recorridos en escritorio y móvil, y la demostración
```

Si ya tienes Chrome, puedes usarlo sin descargar otro navegador:
`NAVEGADOR=chrome npm run test:e2e` (en PowerShell,
`$env:NAVEGADOR='chrome'; npm run test:e2e`).

Lo que más me gustó de las pruebas: cada ataque se comprueba en las dos
direcciones. **Tiene que funcionar** contra la tienda vulnerable y **tiene que
fallar** contra la segura. Y hay otras que comprueban que las defensas no
estorban a quien compra con normalidad.

## Lo que no cubre

No está terminado, y a propósito tiene límites:

- La base de datos y las sesiones viven en memoria: al cerrar, se borran.
- El bloqueo de acceso cuenta por correo y dirección IP. Frena a un atacante,
  pero no a muchos coordinados; una tienda real añadiría verificación en dos
  pasos y detección de contraseñas filtradas.
- Siete fallos no son todos los posibles. No se tratan, por ejemplo, CSRF ni SSRF.

---

Proyecto personal de aprendizaje. Todos los nombres, direcciones y productos son
inventados. Licencia [MIT](LICENSE).
