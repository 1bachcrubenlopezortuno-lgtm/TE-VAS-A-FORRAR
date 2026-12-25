import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearBuscador } from '../js/buscador.js';

const { fichas } = JSON.parse(readFileSync(new URL('../datos/personajes-quien.json', import.meta.url), 'utf8'));
const nombres = fichas.map((f) => f.nombre);
const { sugerir, resolver } = crearBuscador(nombres);

test('sugiere al escribir sin importar tildes, mayúsculas, guiones ni el orden', () => {
  for (const [texto, nombre] of [['dali', 'Salvador Dalí'], ['LEO MES', 'Leo Messi'], ['messi leo', 'Leo Messi'], ['spiderman', 'Spider-Man'],
    ['acdc', 'AC/DC'], ['jk row', 'J. K. Rowling'], ['etoo', "Samuel Eto'o"], ['el pikachu', 'Pikachu'], ['cantinf', 'Mario Moreno «Cantinflas»']]) {
    assert.ok(sugerir(texto).includes(nombre), `${texto}: ${sugerir(texto)}`);
  }
});

test('perdona las faltas en los nombres difíciles', () => {
  for (const [texto, nombre] of [['nietsche', 'Friedrich Nietzsche'], ['shwarzenegger', 'Arnold Schwarzenegger'], ['chaikosvki', 'Piotr Ilich Chaikovski']]) {
    assert.ok(sugerir(texto).includes(nombre), `${texto}: ${sugerir(texto)}`);
  }
});

test('no saca nada con el cuadro vacío ni con tonterías, y nunca más de 5', () => {
  for (const t of ['', '   ', '¿?', 'q', 'qwertyuiop']) assert.deepEqual(sugerir(t), [], t);
  assert.equal(sugerir('ma').length, 5);
});

test('lo que se llama justo así sale antes', () => {
  assert.equal(sugerir('pan')[0], 'Pan');
  assert.equal(sugerir('robin')[0], 'Robin');
});

test('resolver acepta el apellido si solo hay uno y pide elegir si hay varios', () => {
  assert.deepEqual(resolver('messi'), ['Leo Messi']);
  assert.deepEqual(resolver('EL NEWTON'), ['Isaac Newton']);
  assert.deepEqual(resolver('L').sort(), ['L', 'Samuel L. Jackson']);
  assert.deepEqual(resolver('quevedo').sort(), ['Francisco de Quevedo', 'Leonardo Torres Quevedo', 'Quevedo']);
  assert.deepEqual(resolver('mess'), []);
  assert.deepEqual(resolver(''), []);
});

test('cualquier personaje se puede acertar: su nombre completo lo encuentra y sale entre las sugerencias', () => {
  for (const n of nombres) {
    assert.ok(resolver(n).includes(n), n);
    assert.ok(sugerir(n).includes(n), n);
  }
});
