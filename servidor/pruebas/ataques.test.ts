import { CASOS } from '../src/laboratorio/casos';
import { codigoDe, probar } from '../src/laboratorio/probar';

describe.each(CASOS.map((caso) => [caso.nombre, caso] as const))('%s', (_nombre, caso) => {
  test('funciona contra la tienda vulnerable', async () => {
    expect((await probar(caso, 'vulnerable')).abierta).toBe(true);
  });

  test('no funciona contra la tienda segura', async () => {
    expect((await probar(caso, 'segura')).abierta).toBe(false);
  });

  test('enseña el código real de las dos versiones', () => {
    expect(codigoDe(caso, 'vulnerable')).toContain('Fallo:');
    expect(codigoDe(caso, 'segura')).not.toContain('Fallo:');
    expect(codigoDe(caso, 'segura').length).toBeGreaterThan(100);
  });
});

test('la tienda segura deja rastro de los ataques que puede reconocer', async () => {
  const anotados = await Promise.all(CASOS.map(async (caso) => (await probar(caso, 'segura')).anotado));
  expect(anotados.flat().sort()).toEqual(
    ['acceso_bloqueado', 'acceso_fallido', 'aviso_de_pago_falso', 'cupon_rechazado', 'pedido_no_accesible', 'precio_manipulado', 'resena_saneada'].sort(),
  );
});
