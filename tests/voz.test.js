import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elegirVoz, limpiarParaVoz } from '../js/voz.js';

const v = (name, lang) => ({ name, lang });

test('elegirVoz prefiere español de España con voz masculina conocida', () => {
  const voces = [v('Google US English', 'en-US'), v('Microsoft Helena', 'es-ES'), v('Microsoft Pablo', 'es-ES'), v('Paulina', 'es-MX')];
  assert.equal(elegirVoz(voces).name, 'Microsoft Pablo');
});

test('elegirVoz sin voces de España coge otro español', () => {
  assert.equal(elegirVoz([v('Alex', 'en-US'), v('Paulina', 'es-MX')]).name, 'Paulina');
});

test('elegirVoz sin español devuelve null', () => {
  assert.equal(elegirVoz([v('Alex', 'en-US')]), null);
  assert.equal(elegirVoz([]), null);
});

test('limpiarParaVoz quita emojis y lee bien los euros', () => {
  assert.equal(limpiarParaVoz('¡Toma! 📞 Te vas con 1.000 €'), '¡Toma! Te vas con 1.000 euros');
});
