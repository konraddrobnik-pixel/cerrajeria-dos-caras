# Informe de auditoría: Cerrajería Dos Caras

**Objeto:** `/api/vulnerable`, la versión insegura de la tienda
**Entorno:** local, con datos inventados
**Método:** revisión de código y pruebas manuales por HTTP, repetidas después de forma automática
**Referencia:** OWASP Top 10:2025
**Alcance:** búsqueda, acceso, pedidos, cupones, avisos de pago y reseñas

## Resumen

Se han encontrado **siete fallos: dos críticos, cuatro altos y uno medio**. Con ellos, un cliente cualquiera puede llevarse productos sin pagarlos, leer los datos de otros clientes y entrar en sus cuentas. Ninguno exige conocimientos avanzados.

Los seis están corregidos en `/api/segura` y comprobados con pruebas automáticas.

| N.º | Hallazgo | Gravedad | Prioridad | Estado |
|---|---|---|---|---|
| H-01 | Inyección SQL en el buscador | Crítica | Inmediata | Corregido |
| H-02 | Avisos de pago sin verificar | Crítica | Inmediata | Corregido |
| H-03 | Acceso a pedidos ajenos | Alta | Inmediata | Corregido |
| H-04 | Precio decidido por el cliente | Alta | Inmediata | Corregido |
| H-05 | Acceso sin límite de intentos | Alta | Esta semana | Corregido |
| H-06 | Cupones caducados que se aceptan | Media | Próxima versión | Corregido |
| H-07 | Reseñas sin sanear (XSS almacenado) | Alta | Esta semana | Corregido |

**Cómo se ha valorado la gravedad.** Es *crítica* si permite un daño directo a todo el negocio sin necesitar nada especial; *alta* si afecta a clientes o ingresos y es fácil de repetir; *media* si el daño es limitado o depende de una condición previa. Es una valoración cualitativa, no una puntuación CVSS.

## H-01 · Inyección SQL en el buscador

**Gravedad:** crítica · **CWE-89** · **A05 Injection** · `caras/vulnerable/busqueda.ts`

**Qué ocurre.** El texto de la búsqueda se pega dentro de la consulta SQL. Con una comilla se cierra el texto y lo que sigue se ejecuta como parte de la orden.

**Prueba.** `GET /productos?q=' OR 1=1 --` devuelve nueve productos en lugar de ocho. El noveno, «Prototipo M-1», no está publicado.

**Impacto.** Se saltan los filtros de la tienda. En un caso real, podría permitir leer otras tablas, como la de clientes.

**Corrección.** Consulta preparada, con el texto como parámetro. Se añade `instr` en lugar de `LIKE` para que `%` y `_` tampoco tengan un significado especial.

## H-02 · Avisos de pago sin verificar

**Gravedad:** crítica · **CWE-345** · **A08 Software or Data Integrity Failures** · `caras/vulnerable/pago.ts`

**Qué ocurre.** La dirección que recibe los avisos del banco no comprueba quién los envía.

**Prueba.** Tras hacer un pedido de 84,50 € sin pagarlo, basta un `POST /pagos/aviso` con su número para que figure como `pagado`.

**Impacto.** Mercancía enviada sin cobrar. El pedido parece normal, así que solo se descubre al conciliar las cuentas.

**Corrección.** Cada aviso lleva una firma HMAC-SHA256 del cuerpo original y de la hora de envío. Se rechaza si la firma no coincide o si tiene más de cinco minutos. La comparación se hace en tiempo constante.

**Riesgo que queda.** Un aviso auténtico podría repetirse dentro de esos cinco minutos. Aquí no tiene efecto, porque marcar como pagado dos veces da el mismo resultado. Si el aviso sumara saldo, haría falta guardar los identificadores ya usados.

## H-03 · Acceso a pedidos ajenos

**Gravedad:** alta · **CWE-639** · **A01 Broken Access Control** · `caras/vulnerable/pedidos.ts`

**Qué ocurre.** Se comprueba que hay una sesión abierta, pero no que el pedido sea de esa persona.

**Prueba.** Con la sesión de Ana, `GET /pedidos/1002` devuelve el pedido de Bruno, incluida su dirección.

**Impacto.** Los números son correlativos, así que se pueden recorrer todos. Es una fuga de datos personales, con posibles consecuencias legales por protección de datos.

**Corrección.** El dueño forma parte de la consulta. Un pedido ajeno recibe el mismo `404` que uno que no existe, y el intento queda anotado.

## H-04 · Precio decidido por el cliente

**Gravedad:** alta · **CWE-602** · **A06 Insecure Design** · `caras/vulnerable/compra.ts`

**Qué ocurre.** El navegador envía el precio de cada producto y el servidor lo usa para calcular el total.

**Prueba.** Un `POST /pedidos` con `"precio": 1` compra una cerradura de 84,50 € por 0,01 €.

**Impacto.** Ventas a cualquier precio, sin ningún error visible.

**Corrección.** El servidor consulta el precio en su base de datos. Si el recibido no coincide, lo ignora y lo anota.

## H-05 · Acceso sin límite de intentos

**Gravedad:** alta · **CWE-307** y **CWE-204** · **A07 Authentication Failures** · `caras/vulnerable/acceso.ts`

**Qué ocurre.** Se pueden probar contraseñas sin límite. Además, el mensaje de error distingue entre «ese correo no está registrado» y «la contraseña no es correcta».

**Prueba.** Con una lista de seis contraseñas corrientes se entra en la cuenta de Bruno.

**Impacto.** Robo de cuentas con contraseñas débiles, y confirmación de qué correos tienen cuenta.

**Corrección.** Tras cinco fallos en quince minutos, se bloquean los intentos para ese correo desde esa dirección. El mensaje y el trabajo realizado son los mismos exista o no el correo.

**Riesgo que queda.** Un ataque repartido entre muchas direcciones IP no se detecta. Se recomienda añadir verificación en dos pasos.

## H-06 · Cupones caducados que se aceptan

**Gravedad:** media · **CWE-636** · **A10 Mishandling of Exceptional Conditions** · `caras/vulnerable/cupon.ts`

**Qué ocurre.** Si la fecha de caducidad no se puede leer, el error se captura, no se trata y el cupón se da por bueno.

**Prueba.** `FERIA24` tiene como caducidad «finales de mayo». Aplica un 60 % de descuento.

**Impacto.** Descuentos no previstos. Depende de que exista un dato mal escrito, y por eso se valora como medio.

**Corrección.** Cualquier cupón que no se pueda comprobar se rechaza y se anota.

## H-07 · Reseñas sin sanear (XSS almacenado)

**Gravedad:** alta · **CWE-79** · **A05 Injection** · `caras/vulnerable/resenas.ts`

**Qué ocurre.** El texto de una reseña se guarda y se muestra tal cual. Si contiene etiquetas HTML, el navegador de quien la lee las interpreta en lugar de mostrarlas como texto.

**Prueba.** Se publica una reseña con `Buen candado <script>robarSesion()</script>`. Al leerla, el `<script>` llega entero, listo para ejecutarse.

**Impacto.** Es un XSS almacenado: afecta a **todos** los que lean la reseña. Con él se podría robar la sesión de cada cliente y actuar en su nombre.

**Corrección.** Antes de guardarla, se escapan los caracteres especiales (`<` pasa a `&lt;`, etc.), de modo que el programa se muestra como texto y no se ejecuta. Un marco como Angular, además, escapa por defecto al pintar: defensa en profundidad.

## Observación general: la falta de registro

En la versión vulnerable, ninguno de los seis ataques deja un aviso. Aunque se corrigieran los fallos, la tienda no sabría que la están atacando (**A09 Security Logging and Alerting Failures**). La versión segura anota cinco tipos de intento con un nombre propio, para poder crear alertas a partir de ellos. La inyección SQL no genera aviso: con la consulta corregida es una búsqueda más, y solo se vería al analizar las peticiones.

## Comprobación

`npm test` repite los seis ataques contra las dos versiones. La integración continua los ejecuta con cada cambio, de modo que un fallo corregido no puede volver sin que se note.
