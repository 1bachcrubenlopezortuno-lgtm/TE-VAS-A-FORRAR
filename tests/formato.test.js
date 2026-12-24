import { test } from 'node:test';
import assert from 'node:assert/strict';
import { euros, letra } from '../js/formato.js';

test('euros con punto de miles también en 4 cifras', () => {
  assert.equal(euros(0), '0 €');
  assert.equal(euros(500), '500 €');
  assert.equal(euros(1000), '1.000 €');
  assert.equal(euros(32000), '32.000 €');
  assert.equal(euros(1000000), '1.000.000 €');
});

test('letra de respuesta', () => {
  assert.deepEqual([0, 1, 2, 3].map(letra), ['A', 'B', 'C', 'D']);
});

import { puntos } from '../js/formato.js';

test('puntos con separador de miles', () => {
  assert.equal(puntos(0), '0 puntos');
  assert.equal(puntos(900), '900 puntos');
  assert.equal(puntos(9000), '9.000 puntos');
});
