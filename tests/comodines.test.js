import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cincuenta, publico, llamada } from '../js/comodines.js';
import { crearRng } from '../js/aleatorio.js';

const Q = (correcta = 2, tema = 'futbol') => ({ id: 'x', tema, nivel: 1, respuestas: ['a', 'b', 'c', 'd'], correcta });
const N = 4000;

test('cincuenta nunca quita la correcta y devuelve 2 distintos', () => {
  const rng = crearRng(1);
  for (let i = 0; i < N; i++) {
    const c = i % 4;
    const r = cincuenta(Q(c), rng);
    assert.equal(r.length, 2);
    assert.notEqual(r[0], r[1]);
    assert.ok(!r.includes(c));
  }
});

test('publico suma 100 y da 0 a las eliminadas', () => {
  const rng = crearRng(2);
  for (let i = 0; i < 500; i++) {
    const elim = i % 2 ? [0, 3] : [];
    const r = publico(Q(2), 1 + (i % 15), rng, elim);
    assert.equal(r.length, 4);
    assert.equal(r.reduce((a, b) => a + b, 0), 100);
    r.forEach((v) => assert.ok(Number.isInteger(v) && v >= 0));
    for (const e of elim) assert.equal(r[e], 0);
  }
});

function tasaGanaCorrecta(nivel) {
  const rng = crearRng(3);
  let gana = 0;
  for (let i = 0; i < N; i++) {
    const r = publico(Q(1), nivel, rng);
    if (r[1] === Math.max(...r) && r.filter((v) => v === r[1]).length === 1) gana++;
  }
  return gana / N;
}

test('publico nivel 1: la correcta gana más del 85 %', () => {
  assert.ok(tasaGanaCorrecta(1) > 0.85);
});

test('publico nivel 15: la correcta gana entre el 35 % y el 55 %', () => {
  const t = tasaGanaCorrecta(15);
  assert.ok(t >= 0.35 && t <= 0.55, `tasa ${t}`);
});

test('llamada domina nivel 1: acierta más del 90 %', () => {
  const rng = crearRng(4);
  const amigo = { temas: { futbol: 'domina' } };
  let ok = 0;
  for (let i = 0; i < N; i++) {
    const r = llamada(Q(3), 1, amigo, rng);
    assert.equal(r.tono, 'seguro');
    if (r.indice === 3) ok++;
  }
  assert.ok(ok / N > 0.9);
});

test('llamada niidea nivel 15: null en torno al 50 %', () => {
  const rng = crearRng(5);
  const amigo = { temas: { futbol: 'niidea' } };
  let nulos = 0;
  for (let i = 0; i < N; i++) {
    const r = llamada(Q(0), 15, amigo, rng);
    if (r.indice === null) { nulos++; assert.equal(r.tono, 'sinidea'); } else assert.equal(r.tono, 'dudando');
  }
  const t = nulos / N;
  assert.ok(t >= 0.4 && t <= 0.6, `tasa ${t}`);
});

test('llamada defiende → tono dudando', () => {
  const r = llamada(Q(0), 5, { temas: { futbol: 'defiende' } }, crearRng(6));
  assert.equal(r.tono, 'dudando');
});

test('llamada nunca señala una eliminada', () => {
  const rng = crearRng(7);
  const amigo = { temas: { futbol: 'niidea' } };
  for (let i = 0; i < N; i++) {
    const r = llamada(Q(1), 15, amigo, rng, [0, 2]);
    if (r.indice !== null) assert.ok(r.indice === 1 || r.indice === 3);
  }
});

test('tema ausente en amigo.temas cuenta como niidea', () => {
  const rng = crearRng(8);
  let nulos = 0;
  for (let i = 0; i < 1000; i++) if (llamada(Q(0, 'arte'), 1, { temas: {} }, rng).indice === null) nulos++;
  assert.ok(nulos > 350 && nulos < 650);
});

import { preguntaDeCambio, comentarioLlamada } from '../js/comodines.js';

const banco = [
  { id: 'a01', tema: 'bar', nivel: 3 }, { id: 'a02', tema: 'cine', nivel: 3 }, { id: 'a03', tema: 'arte', nivel: 4 },
  { id: 'a04', tema: 'bar', nivel: 12 }, { id: 'a05', tema: 'bar', nivel: 7 },
];

test('preguntaDeCambio da otra del mismo nivel que no esté en la partida', () => {
  for (let s = 0; s < 50; s++) {
    const q = preguntaDeCambio(banco, banco[0], new Set(['a01']), crearRng(s));
    assert.equal(q.id, 'a02');
  }
});

test('preguntaDeCambio sin nada del mismo nivel coge otra del mismo tramo', () => {
  const q = preguntaDeCambio(banco, banco[0], new Set(['a01', 'a02']), crearRng(1));
  assert.equal(q.id, 'a03');
});

test('preguntaDeCambio devuelve null si no queda ninguna del tramo', () => {
  assert.equal(preguntaDeCambio(banco, banco[3], new Set(['a04']), crearRng(1)), null);
});

const amigo = { frases: { acierta: ['¡Te lo dije!'], falla: ['Perdona, bro.'] } };

test('comentarioLlamada: si el amigo dijo la correcta, presume', () => {
  assert.deepEqual(comentarioLlamada(amigo, { indice: 2 }, 2, crearRng(1)), { texto: '¡Te lo dije!', expresion: 'contento' });
});

test('comentarioLlamada: si el amigo se equivocó, se disculpa', () => {
  assert.deepEqual(comentarioLlamada(amigo, { indice: 1 }, 2, crearRng(1)), { texto: 'Perdona, bro.', expresion: 'sorprendido' });
});

test('comentarioLlamada: sin respuesta o sin frases no comenta', () => {
  assert.equal(comentarioLlamada(amigo, { indice: null }, 2, crearRng(1)), null);
  assert.equal(comentarioLlamada({ frases: {} }, { indice: 2 }, 2, crearRng(1)), null);
});
