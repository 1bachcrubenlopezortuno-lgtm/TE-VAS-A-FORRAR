import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearAlmacen } from '../js/almacen.js';

function memoria() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}
const roto = { getItem() { throw new Error('no'); }, setItem() { throw new Error('cuota'); }, removeItem() { throw new Error('no'); } };

test('guarda y lee el apodo con prefijo tvaf:', () => {
  const s = memoria();
  const a = crearAlmacen(s);
  assert.equal(a.leerApodo(), '');
  a.guardarApodo('Curro');
  assert.equal(a.leerApodo(), 'Curro');
  assert.ok([...s._m.keys()].every((k) => k.startsWith('tvaf:')));
});

test('guardarSiMejor solo sobrescribe si hay más premio', () => {
  const a = crearAlmacen(memoria());
  assert.equal(a.leerMejor(), null);
  assert.equal(a.guardarSiMejor({ aciertos: 7, premio: 4000 }), true);
  assert.equal(a.guardarSiMejor({ aciertos: 3, premio: 300 }), false);
  assert.deepEqual(a.leerMejor(), { aciertos: 7, premio: 4000 });
  assert.equal(a.guardarSiMejor({ aciertos: 10, premio: 32000 }), true);
  assert.deepEqual(a.leerMejor(), { aciertos: 10, premio: 32000 });
});

test('anotarVistas conserva las últimas 2000', () => {
  const a = crearAlmacen(memoria());
  a.anotarVistas(Array.from({ length: 1990 }, (_, i) => `a${i}`));
  a.anotarVistas(Array.from({ length: 20 }, (_, i) => `b${i}`));
  const v = a.leerVistas();
  assert.equal(v.size, 2000);
  assert.ok(v.has('b19') && v.has('a10') && !v.has('a9'));
});

test('silencio', () => {
  const a = crearAlmacen(memoria());
  assert.equal(a.leerSilencio(), false);
  a.guardarSilencio(true);
  assert.equal(a.leerSilencio(), true);
});

test('datos corruptos devuelven valores por defecto', () => {
  const s = memoria();
  s.setItem('tvaf:mejor', '{no json');
  s.setItem('tvaf:vistas', '"texto"');
  const a = crearAlmacen(s);
  assert.equal(a.leerMejor(), null);
  assert.equal(a.leerVistas().size, 0);
});

for (const [nombre, st] of [['storage que lanza', roto], ['storage undefined', undefined]]) {
  test(`${nombre}: nada lanza y da valores por defecto (Review Focus 3)`, () => {
    const a = crearAlmacen(st);
    assert.doesNotThrow(() => {
      a.guardarApodo('x'); a.guardarSilencio(true); a.anotarVistas(['a']); a.guardarSiMejor({ aciertos: 1, premio: 100 });
    });
    assert.equal(a.leerApodo(), '');
    assert.equal(a.leerVistas().size, 0);
    assert.equal(a.leerMejor(), null);
    assert.equal(a.leerSilencio(), false);
  });
}

test('voz de Omar: activada por defecto y se guarda', () => {
  const a = crearAlmacen(memoria());
  assert.equal(a.leerVoz(), true);
  a.guardarVoz(false);
  assert.equal(a.leerVoz(), false);
});

test('las vistas de cada modo van aparte', () => {
  const m = new Map();
  const a = crearAlmacen({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) });
  a.anotarVistas(['geo001']);
  a.anotarVistas(['reyes-01', 'reyes-02'], 'quien');
  a.anotarVistas(['reyes-01'], 'quien');
  assert.deepEqual([...a.leerVistas()], ['geo001']);
  assert.deepEqual([...a.leerVistas('quien')], ['reyes-02', 'reyes-01']);
});
