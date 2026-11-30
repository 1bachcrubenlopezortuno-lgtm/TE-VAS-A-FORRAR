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

test('ninguna frase usa la expresión vetada', () => {
  const todo = JSON.stringify(leer('frases.json')) + JSON.stringify(leer('personajes.json'));
  assert.ok(!/cago/i.test(todo));
});
