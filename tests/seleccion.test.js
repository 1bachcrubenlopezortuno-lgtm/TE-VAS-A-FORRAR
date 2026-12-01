import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seleccionarPreguntas, buscarPorIds } from '../js/seleccion.js';
import { crearRng } from '../js/aleatorio.js';

const TEMAS3 = ['historia', 'futbol', 'cine'];
function banco(porNivel = 3, temas = TEMAS3) {
  const out = [];
  for (let n = 1; n <= 15; n++) {
    for (let k = 0; k < porNivel; k++) {
      out.push({ id: `p${n}_${k}`, nivel: n, tema: temas[k % temas.length], pregunta: '', respuestas: ['a', 'b', 'c', 'd'], correcta: 0 });
    }
  }
  return out;
}

const TEMAS6 = ['historia', 'futbol', 'cine', 'arte', 'bar', 'comida'];
const tramo = (q) => (q.nivel <= 5 ? 0 : q.nivel <= 10 ? 1 : 2);

test('devuelve 15: 5 fáciles, 5 medias y 5 difíciles, ordenadas por nivel', () => {
  for (let s = 0; s < 200; s++) {
    const r = seleccionarPreguntas(banco(6, TEMAS6), crearRng(s));
    assert.equal(r.length, 15);
    assert.equal(new Set(r.map((q) => q.id)).size, 15);
    r.forEach((q, i) => assert.equal(tramo(q), Math.floor(i / 5), `semilla ${s}, pos ${i}`));
    for (let i = 1; i < 15; i++) assert.ok(r[i].nivel >= r[i - 1].nivel, `semilla ${s}, pos ${i}`);
  }
});

test('un tramo puede salir entero de un mismo nivel si solo ese tiene preguntas', () => {
  const b = banco(3, TEMAS6).filter((q) => tramo(q) !== 0 || q.nivel === 2);
  b.push(...[0, 1, 2].map((k) => ({ id: `extra${k}`, nivel: 2, tema: TEMAS6[k + 3] })));
  const r = seleccionarPreguntas(b, crearRng(3));
  r.slice(0, 5).forEach((q) => assert.equal(q.nivel, 2));
});

test('no repite tema seguido cuando hay alternativa', () => {
  for (let s = 0; s < 500; s++) {
    const r = seleccionarPreguntas(banco(6, TEMAS6), crearRng(s));
    for (let i = 1; i < 15; i++) assert.notEqual(r[i].tema, r[i - 1].tema, `semilla ${s}, pos ${i}`);
  }
});

test('evita las vistas cuando hay alternativa', () => {
  const b = banco(3, TEMAS6);
  const vistas = new Set(b.filter((q) => !q.id.endsWith('_2')).map((q) => q.id));
  const r = seleccionarPreguntas(b, crearRng(4), vistas);
  for (const q of r) assert.ok(!vistas.has(q.id));
});

test('todas vistas y un solo tema → sigue devolviendo 15 por tramos (Review Focus 4)', () => {
  const b = banco(2, ['bar']);
  const vistas = new Set(b.map((q) => q.id));
  const r = seleccionarPreguntas(b, crearRng(9), vistas);
  assert.equal(r.length, 15);
  r.forEach((q, i) => assert.equal(tramo(q), Math.floor(i / 5)));
});

test('prefiere no vistas aunque repitan tema', () => {
  const b = banco(3, TEMAS6);
  const noVistas = new Set(['p1_0', 'p2_0', 'p3_0', 'p4_0', 'p5_0']);
  b.filter((q) => noVistas.has(q.id)).forEach((q) => { q.tema = 'cine'; });
  const vistas = new Set(b.filter((q) => q.nivel <= 5 && !noVistas.has(q.id)).map((q) => q.id));
  const r = seleccionarPreguntas(b, crearRng(1), vistas);
  assert.deepEqual(r.slice(0, 5).map((q) => q.id), [...noVistas]);
});

test('un tramo con menos de 5 preguntas lanza error', () => {
  const b = banco(1).filter((q) => q.nivel !== 12);
  assert.throws(() => seleccionarPreguntas(b, crearRng(1)), { message: 'Faltan preguntas difíciles: hay 4 y hacen falta 5' });
});

test('buscarPorIds respeta el orden', () => {
  const b = banco();
  const r = buscarPorIds(b, ['p3_1', 'p1_0', 'p2_2']);
  assert.deepEqual(r.map((q) => q.id), ['p3_1', 'p1_0', 'p2_2']);
});

test('buscarPorIds devuelve null si falta un id', () => {
  assert.equal(buscarPorIds(banco(), ['p1_0', 'noexiste']), null);
});
