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

test('devuelve 15, una por nivel, en orden', () => {
  const r = seleccionarPreguntas(banco(), crearRng(1));
  assert.equal(r.length, 15);
  r.forEach((q, i) => assert.equal(q.nivel, i + 1));
});

test('no repite tema seguido cuando hay alternativa', () => {
  for (let s = 0; s < 500; s++) {
    const r = seleccionarPreguntas(banco(), crearRng(s));
    for (let i = 1; i < 15; i++) assert.notEqual(r[i].tema, r[i - 1].tema, `semilla ${s}, pos ${i}`);
  }
});

test('evita las vistas cuando hay alternativa', () => {
  const b = banco();
  const vistas = new Set(b.filter((q) => !q.id.endsWith('_2')).map((q) => q.id));
  const r = seleccionarPreguntas(b, crearRng(4), vistas);
  for (const q of r) assert.ok(!vistas.has(q.id));
});

test('todas vistas y un solo tema por nivel → sigue devolviendo 15 (Review Focus 4)', () => {
  const b = banco(2, ['bar']);
  const vistas = new Set(b.map((q) => q.id));
  const r = seleccionarPreguntas(b, crearRng(9), vistas);
  assert.equal(r.length, 15);
  r.forEach((q, i) => assert.equal(q.nivel, i + 1));
});

test('prefiere no vista aunque repita tema', () => {
  // nivel 2 solo tiene una no vista, del mismo tema que la de nivel 1
  const b = [
    { id: 'a1', nivel: 1, tema: 'cine' },
    { id: 'b1', nivel: 2, tema: 'cine' }, { id: 'b2', nivel: 2, tema: 'futbol' },
    ...banco(1).filter((q) => q.nivel > 2),
  ];
  const r = seleccionarPreguntas(b, crearRng(1), new Set(['b2']));
  assert.equal(r[1].id, 'b1');
});

test('nivel vacío lanza error', () => {
  const b = banco().filter((q) => q.nivel !== 7);
  assert.throws(() => seleccionarPreguntas(b, crearRng(1)), { message: 'Sin preguntas de nivel 7' });
});

test('buscarPorIds respeta el orden', () => {
  const b = banco();
  const r = buscarPorIds(b, ['p3_1', 'p1_0', 'p2_2']);
  assert.deepEqual(r.map((q) => q.id), ['p3_1', 'p1_0', 'p2_2']);
});

test('buscarPorIds devuelve null si falta un id', () => {
  assert.equal(buscarPorIds(banco(), ['p1_0', 'noexiste']), null);
});
