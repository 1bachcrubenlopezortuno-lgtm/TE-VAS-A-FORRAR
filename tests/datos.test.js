import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validarFrases, validarPersonajes } from '../js/validar.js';

const leer = (f) => JSON.parse(readFileSync(new URL(`../datos/${f}`, import.meta.url), 'utf8'));

test('datos/frases.json valida sin errores', () => {
  assert.deepEqual(validarFrases(leer('frases.json')), []);
});

test('datos/personajes.json valida sin errores', () => {
  assert.deepEqual(validarPersonajes(leer('personajes.json')), []);
});

test('Omar habla en español estándar, sin andaluz', () => {
  const todo = JSON.stringify(leer('frases.json'));
  assert.doesNotMatch(todo, /(?<!\p{L})(quillo|illo|miarma|ozú|ojú|pisha|arsa|chacho|jartá|bienvenío|pa casa)(?!\p{L})/iu);
});

test('Omar no menciona Marruecos', () => {
  assert.doesNotMatch(JSON.stringify(leer('frases.json')), /marruec/i);
});

test('ninguna frase usa la expresión vetada', () => {
  const todo = JSON.stringify(leer('frases.json')) + JSON.stringify(leer('personajes.json'));
  assert.ok(!/cago/i.test(todo));
});

import { validarPreguntas } from '../js/validar.js';

import { TRAMOS } from '../js/config.js';

const MIN_POR_TRAMO = 250;

test('preguntas.json valida sin errores', () => {
  assert.deepEqual(validarPreguntas(leer('preguntas.json')), []);
});

test(`cada tramo de dificultad tiene al menos ${MIN_POR_TRAMO} preguntas`, () => {
  const p = leer('preguntas.json');
  for (const { nombre, desde, hasta } of TRAMOS) {
    const c = p.filter((q) => q.nivel >= desde && q.nivel <= hasta).length;
    assert.ok(c >= MIN_POR_TRAMO, `${nombre}: ${c}`);
  }
});

test('cada nivel tiene al menos 4 temas distintos', () => {
  const p = leer('preguntas.json');
  for (let n = 1; n <= 15; n++) {
    const t = new Set(p.filter((q) => q.nivel === n).map((q) => q.tema));
    assert.ok(t.size >= 4, `nivel ${n}: ${t.size} temas`);
  }
});

test('la respuesta correcta no cae siempre en la misma posición', () => {
  const p = leer('preguntas.json');
  for (let i = 0; i < 4; i++) {
    const frac = p.filter((q) => q.correcta === i).length / p.length;
    assert.ok(frac <= 0.4, `posición ${i}: ${frac}`);
  }
});

test('no hay preguntas repetidas', () => {
  const p = leer('preguntas.json');
  const textos = p.map((q) => q.pregunta.trim().toLowerCase());
  assert.equal(new Set(textos).size, textos.length);
});

import { MOMENTOS } from '../js/validar.js';

test('Omar tiene frases para el comodín de cambiar pregunta', () => {
  assert.ok(MOMENTOS.includes('cambio'));
});

test('cada amigo activo comenta si acertó o falló en la llamada', () => {
  for (const a of leer('personajes.json').amigos.filter((x) => x.activo)) {
    assert.ok(a.frases.acierta?.length >= 2, `${a.nombre}: faltan frases «acierta»`);
    assert.ok(a.frases.falla?.length >= 2, `${a.nombre}: faltan frases «falla»`);
  }
});
