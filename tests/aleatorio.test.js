import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearRng, barajar, elegir, semillaNueva } from '../js/aleatorio.js';
import { PREMIOS, SEGUROS, TEMAS, NOMBRES_TEMA, TIEMPOS } from '../js/config.js';

test('misma semilla, misma secuencia', () => {
  const a = crearRng(42), b = crearRng(42);
  const va = [a(), a(), a(), a(), a()];
  const vb = [b(), b(), b(), b(), b()];
  assert.deepEqual(va, vb);
});

test('valores en [0,1)', () => {
  const r = crearRng(7);
  for (let i = 0; i < 1000; i++) {
    const v = r();
    assert.ok(v >= 0 && v < 1, `valor fuera de rango: ${v}`);
  }
});

test('barajar no muta y conserva elementos', () => {
  const orig = [1, 2, 3, 4, 5];
  const res = barajar(orig, crearRng(3));
  assert.deepEqual([...res].sort((x, y) => x - y), [1, 2, 3, 4, 5]);
  assert.deepEqual(orig, [1, 2, 3, 4, 5]);
});

test('barajar es determinista', () => {
  const arr = Array.from({ length: 20 }, (_, i) => i);
  assert.deepEqual(barajar(arr, crearRng(99)), barajar(arr, crearRng(99)));
});

test('elegir devuelve un elemento del array', () => {
  const r = crearRng(5);
  for (let i = 0; i < 50; i++) assert.ok(['a', 'b', 'c'].includes(elegir(['a', 'b', 'c'], r)));
});

test('semillaNueva es entero de 32 bits sin signo', () => {
  const s = semillaNueva();
  assert.ok(Number.isInteger(s) && s >= 0 && s <= 0xffffffff);
});

test('config', () => {
  assert.equal(PREMIOS.length, 15);
  assert.equal(PREMIOS[14], 1000000);
  assert.deepEqual(PREMIOS, [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000]);
  assert.deepEqual(SEGUROS, [5, 10]);
  assert.equal(TEMAS.length, 15);
  for (const t of TEMAS) assert.ok(NOMBRES_TEMA[t], `falta nombre de ${t}`);
  assert.deepEqual(TIEMPOS, { primeraTardanza: 15000, entreTardanzas: 15000, suspense: 1800 });
});
