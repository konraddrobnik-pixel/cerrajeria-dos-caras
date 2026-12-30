import { CLIENTES } from '../base';

export interface Respuesta {
  estado: number;
  cuerpo: any;
}

export type Pedir = (
  explicacion: string,
  metodo: 'GET' | 'POST',
  ruta: string,
  opciones?: { cuerpo?: unknown; sesion?: string },
) => Promise<Respuesta>;

export interface Caso {
  id: string;
  archivo: string;
  nombre: string;
  categoria: string;
  cwe: string;
  gravedad: 'Crítica' | 'Alta' | 'Media';
  resumen: string;
  comparacion: string;
  consecuencia: string;
  arreglo: string;
  /** Hace la prueba contra una cara y dice si el atacante se ha salido con la suya. */
  probar(pedir: Pedir): Promise<{ abierta: boolean; conclusion: string }>;
}

const euros = (centimos: number) =>
  (centimos / 100).toLocaleString('es-ES', { minimumFractionDigits: 2 }) + ' €';

async function entrarComoAna(pedir: Pedir): Promise<string> {
  const { cuerpo } = await pedir('Ana entra en su cuenta', 'POST', '/acceso', { cuerpo: CLIENTES.ana });
  return cuerpo.sesion;
}

export const CASOS: Caso[] = [
  {
    id: 'pedido-ajeno',
    archivo: 'pedidos.ts',
    nombre: 'Leer el pedido de otra persona',
    categoria: 'A01 Broken Access Control',
    cwe: 'CWE-639',
    gravedad: 'Alta',
    resumen: 'Ana cambia un número en la dirección y aparece el pedido de Bruno, con su domicilio.',
    comparacion: 'Es como si en recogidas te dieran cualquier paquete solo por tener un resguardo, sin mirar si el número es el tuyo.',
    consecuencia: 'Con un pequeño programa que vaya sumando uno, se podrían copiar los datos de todos los clientes.',
    arreglo: 'Buscar siempre el pedido junto con su dueño. Si no coincide, se responde igual que si no existiera, para no dar pistas.',
    async probar(pedir) {
      const sesion = await entrarComoAna(pedir);
      const { estado, cuerpo } = await pedir('Pide el 1002, que es de Bruno', 'GET', '/pedidos/1002', { sesion });
      return estado === 200
        ? { abierta: true, conclusion: `Ana ya sabe dónde vive Bruno: ${cuerpo.direccion}.` }
        : { abierta: false, conclusion: 'Para Ana, ese pedido no existe.' };
    },
  },
  {
    id: 'busqueda',
    archivo: 'busqueda.ts',
    nombre: 'Dar órdenes a la base de datos desde el buscador',
    categoria: 'A05 Injection',
    cwe: 'CWE-89',
    gravedad: 'Crítica',
    resumen: 'Una comilla en el buscador rompe la consulta y salen productos que la tienda no ha publicado.',
    comparacion: 'Es como rellenar el campo «nombre» de un formulario con «Ana, y abra la caja fuerte», y que alguien lo cumpla.',
    consecuencia: 'Aquí se filtra un producto secreto. En una tienda real podría acabar filtrándose la base de datos entera.',
    arreglo: 'Mandar el texto aparte de la consulta, con parámetros. La base lo trata como un dato, nunca como una orden.',
    async probar(pedir) {
      const texto = encodeURIComponent("' OR 1=1 --");
      const { cuerpo } = await pedir("Busca  ' OR 1=1 --", 'GET', `/productos?q=${texto}`);
      const oculto = Array.isArray(cuerpo) && cuerpo.find((p: { tipo: string }) => p.tipo === 'Sin publicar');
      return oculto
        ? { abierta: true, conclusion: `Ha salido «${oculto.nombre}», que no está publicado.` }
        : { abierta: false, conclusion: 'Ningún producto se llama así: cero resultados.' };
    },
  },
  {
    id: 'pago-falso',
    archivo: 'pago.ts',
    nombre: 'Hacerse pasar por el banco',
    categoria: 'A08 Software or Data Integrity Failures',
    cwe: 'CWE-345',
    gravedad: 'Crítica',
    resumen: 'El cliente avisa a la tienda, en nombre del banco, de que su propio pedido está pagado.',
    comparacion: 'Es como llamar a la tienda diciendo «hola, soy del banco, ya os ha pagado» y que envíen el paquete.',
    consecuencia: 'Mercancía enviada sin cobrar, y un pedido que en el sistema parece perfectamente normal.',
    arreglo: 'El banco firma cada aviso (HMAC) con un secreto que solo conocen los dos. Sin firma válida y reciente, no se acepta.',
    async probar(pedir) {
      const sesion = await entrarComoAna(pedir);
      const pedido = await pedir('Hace un pedido y no lo paga', 'POST', '/pedidos', {
        sesion,
        cuerpo: { direccion: 'Calle del Olmo 3', lineas: [{ productoId: 2, cantidad: 1, precio: 8450 }] },
      });
      await pedir('Manda el aviso del banco ella misma', 'POST', '/pagos/aviso', {
        cuerpo: { pedidoId: pedido.cuerpo.id, estado: 'pagado' },
      });
      const final = await pedir('Mira cómo ha quedado', 'GET', `/pedidos/${pedido.cuerpo.id}`, { sesion });
      return final.cuerpo.estado === 'pagado'
        ? { abierta: true, conclusion: `Un pedido de ${euros(final.cuerpo.total)} figura como pagado sin haber pagado nada.` }
        : { abierta: false, conclusion: 'El aviso no lleva firma. El pedido sigue pendiente de pago.' };
    },
  },
  {
    id: 'precio',
    archivo: 'compra.ts',
    nombre: 'Ponerse uno mismo el precio',
    categoria: 'A06 Insecure Design',
    cwe: 'CWE-602',
    gravedad: 'Alta',
    resumen: 'El navegador manda el precio junto con el producto. Ana lo cambia por un céntimo.',
    comparacion: 'Es como cambiar la etiqueta del estante y que en caja cobren lo que pone la etiqueta.',
    consecuencia: 'Ventas a cualquier precio. No salta ningún error, así que se descubre tarde, al cuadrar las cuentas.',
    arreglo: 'Del navegador solo se acepta qué y cuánto. El precio lo consulta siempre la tienda.',
    async probar(pedir) {
      const sesion = await entrarComoAna(pedir);
      const { cuerpo } = await pedir('Compra «La Portera», de 84,50 €, por un céntimo', 'POST', '/pedidos', {
        sesion,
        cuerpo: { direccion: 'Calle del Olmo 3', lineas: [{ productoId: 2, cantidad: 1, precio: 1 }] },
      });
      return cuerpo.total === 1
        ? { abierta: true, conclusion: 'La tienda ha aceptado vender una cerradura por 0,01 €.' }
        : { abierta: false, conclusion: `La tienda ignora el precio recibido y cobra ${euros(cuerpo.total)}.` };
    },
  },
  {
    id: 'contrasena',
    archivo: 'acceso.ts',
    nombre: 'Probar contraseñas sin que nadie te pare',
    categoria: 'A07 Authentication Failures',
    cwe: 'CWE-307',
    gravedad: 'Alta',
    resumen: 'Se prueban contraseñas corrientes contra la cuenta de Bruno hasta que una funciona.',
    comparacion: 'Es como probar llaves en una puerta toda la noche sin que ningún vecino se asome.',
    consecuencia: 'Las cuentas con contraseñas flojas caen solas. Y los mensajes de error confirman qué correos existen.',
    arreglo: 'Cinco fallos y se bloquea quince minutos. El mensaje y el trabajo son los mismos, exista o no el correo.',
    async probar(pedir) {
      const corrientes = ['123456', 'contraseña', 'qwerty', 'bruno', 'madrid', 'tormenta'];
      let ultima: Respuesta = { estado: 0, cuerpo: {} };
      for (const [i, clave] of corrientes.entries()) {
        ultima = await pedir(`Intento ${i + 1}: «${clave}»`, 'POST', '/acceso', {
          cuerpo: { correo: CLIENTES.bruno.correo, clave },
        });
      }
      return ultima.estado === 200
        ? { abierta: true, conclusion: 'Al sexto intento se ha entrado en la cuenta de Bruno.' }
        : { abierta: false, conclusion: 'Bloqueado tras el quinto fallo. La sexta era la buena y ni se ha comprobado.' };
    },
  },
  {
    id: 'cupon',
    archivo: 'cupon.ts',
    nombre: 'Colarse por un error mal tratado',
    categoria: 'A10 Mishandling of Exceptional Conditions',
    cwe: 'CWE-636',
    gravedad: 'Media',
    resumen: 'Un cupón antiguo tiene la fecha mal escrita. El programa falla al leerla y concede el descuento.',
    comparacion: 'Es como un portero que, si no consigue leer tu entrada, te deja pasar por no discutir.',
    consecuencia: 'Descuentos que ya no deberían existir. Es un fallo silencioso: el error se captura y nadie se entera.',
    arreglo: 'Ante la duda, no. Si algo no se puede comprobar, se rechaza, y queda anotado para revisarlo.',
    async probar(pedir) {
      const sesion = await entrarComoAna(pedir);
      const { estado, cuerpo } = await pedir('Compra con FERIA24, un cupón caducado del 60 %', 'POST', '/pedidos', {
        sesion,
        cuerpo: { direccion: 'Calle del Olmo 3', cupon: 'FERIA24', lineas: [{ productoId: 2, cantidad: 1, precio: 8450 }] },
      });
      return estado === 201 && cuerpo.rebaja === 60
        ? { abierta: true, conclusion: `Descuento concedido: ${euros(cuerpo.total)} en lugar de 84,50 €.` }
        : { abierta: false, conclusion: 'Cupón rechazado. El pedido no se crea.' };
    },
  },
  {
    id: 'resena-xss',
    archivo: 'resenas.ts',
    nombre: 'Colar un programa en una reseña',
    categoria: 'A05 Injection',
    cwe: 'CWE-79',
    gravedad: 'Alta',
    resumen: 'Alguien escribe una reseña con un programa escondido. Quien la lea, lo ejecuta sin saberlo.',
    comparacion: 'Es como dejar una nota en el tablón del portal que, al leerla, te vacía el buzón.',
    consecuencia: 'Con ese programa se podría robar la sesión de cada cliente que entre, y colarse en su cuenta.',
    arreglo: 'Guardar la reseña como texto: convertir < y > en símbolos inofensivos para que nunca se ejecuten.',
    async probar(pedir) {
      await pedir('Deja una reseña con un programa escondido', 'POST', '/productos/1/resenas', {
        cuerpo: { autor: 'anónimo', texto: 'Buen candado <script>robarSesion()</script>' },
      });
      const { cuerpo } = await pedir('Otro cliente abre las reseñas del producto', 'GET', '/productos/1/resenas');
      const resena = Array.isArray(cuerpo) && cuerpo.find((r: { texto: string }) => r.texto.includes('robarSesion'));
      return resena && resena.texto.includes('<script>')
        ? { abierta: true, conclusion: 'La reseña guarda <script> tal cual: el navegador lo ejecutaría al mostrarla.' }
        : { abierta: false, conclusion: 'El programa quedó como texto (&lt;script&gt;): se ve, pero no se ejecuta.' };
    },
  },
];
