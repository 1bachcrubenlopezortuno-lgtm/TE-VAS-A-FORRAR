import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codificarReto, decodificarReto, enlaceReto, leerRetoDeHash } from '../js/reto.js';
import { buscarPorIds } from '../js/seleccion.js';

const ids = Array.from({ length: 15 }, (_, i) => `geo${String(i + 1).padStart(3, '0')}`);
const base = { apodo: 'Juanma', aciertos: 9, estado: 'plantado', semilla: 4294967295, ids };

test('ida y vuelta conserva todo', () => {
  assert.deepEqual(decodificarReto(codificarReto(base)), base);
});

test('apodo con ñ, acentos y emojis sobrevive intacto (Review Focus 2)', () => {
  const r = { ...base, apodo: 'Juanmañá 🐟🐟' };
  assert.equal(decodificarReto(codificarReto(r)).apodo, 'Juanmañá 🐟🐟');
});

test('apodo de 40 caracteres se recorta a 20 sin romper emojis', () => {
  const largo = '🐟'.repeat(40);
  const out = decodificarReto(codificarReto({ ...base, apodo: largo })).apodo;
  assert.equal([...out].length, 20);
  assert.equal(out, '🐟'.repeat(20));
});

test('el código solo usa caracteres seguros para URL', () => {
  assert.match(codificarReto({ ...base, apodo: 'ñ?&#/+ 🐟' }), /^[A-Za-z0-9_-]+$/);
});

test('enlace de 15 ids cabe en menos de 400 caracteres', () => {
  const url = enlaceReto('https://ejemplo.github.io/te-vas-a-forrar/', { ...base, apodo: 'x'.repeat(20) });
  assert.ok(url.length < 400, `longitud ${url.length}`);
  assert.ok(url.includes('#reto='));
});

test('leerRetoDeHash lee lo que genera enlaceReto', () => {
  const url = enlaceReto('https://a.b/', base);
  assert.deepEqual(leerRetoDeHash(new URL(url).hash), base);
});

test('basura, hash vacío o forma incorrecta → null', () => {
  assert.equal(decodificarReto('%%%basura'), null);
  assert.equal(decodificarReto(''), null);
  assert.equal(leerRetoDeHash(''), null);
  assert.equal(leerRetoDeHash('#otra=1'), null);
  const mal = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  assert.equal(decodificarReto(mal({ a: 'x', c: 3, e: 'plantado', s: 1, q: ids.slice(0, 14) })), null);
  assert.equal(decodificarReto(mal({ a: 'x', c: 16, e: 'plantado', s: 1, q: ids })), null);
  assert.equal(decodificarReto(mal({ a: 'x', c: 3, e: 'raro', s: 1, q: ids })), null);
  assert.equal(decodificarReto(mal({ a: 'x', c: 3, e: 'plantado', s: -1, q: ids })), null);
  assert.equal(decodificarReto(mal({ a: 5, c: 3, e: 'plantado', s: 1, q: ids })), null);
  assert.equal(decodificarReto(mal([1, 2])), null);
});

test('reto válido con ids inexistentes → buscarPorIds null (Review Focus 1)', () => {
  const banco = ids.slice(0, 14).map((id) => ({ id }));
  const r = decodificarReto(codificarReto(base));
  assert.equal(buscarPorIds(banco, r.ids), null);
});

import { textoComparacion } from '../js/reto.js';

test('textoComparacion habla de aciertos del rival, no de su dinero', () => {
  const pierde = textoComparacion(-1, 'Iván', 9);
  assert.match(pierde, /Iván/);
  assert.match(pierde, /9 aciertos/);
  assert.doesNotMatch(pierde, /€/);
  assert.match(textoComparacion(1, 'Iván', 1), /1 acierto\b/);
  assert.match(textoComparacion(0, 'Iván', 7), /Empate/);
});
