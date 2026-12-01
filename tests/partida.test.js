import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearPartida, elegirRespuesta, revelar, plantarse, aciertos, premioFinal, premioEnJuego, preguntaActual } from '../js/partida.js';

function falsas() {
  return Array.from({ length: 15 }, (_, i) => ({
    id: `fal${String(i).padStart(3, '0')}`, tema: 'bar', nivel: i + 1,
    pregunta: `P${i}`, respuestas: [`ok${i}`, `x${i}`, `y${i}`, `z${i}`], correcta: 0,
  }));
}

function acertar(p) {
  elegirRespuesta(p, preguntaActual(p).correcta);
  return revelar(p);
}
function fallar(p) {
  elegirRespuesta(p, (preguntaActual(p).correcta + 1) % 4);
  return revelar(p);
}
function jugarHasta(n) { // acierta n preguntas
  const p = crearPartida(falsas(), 1);
  for (let i = 0; i < n; i++) acertar(p);
  return p;
}

test('crearPartida conserva la respuesta correcta tras barajar', () => {
  const p = crearPartida(falsas(), 123);
  p.preguntas.forEach((q, i) => assert.equal(q.respuestas[q.correcta], `ok${i}`));
  assert.ok(p.preguntas.some((q) => q.correcta !== 0), 'debería barajar alguna');
});

test('crearPartida no modifica las preguntas originales', () => {
  const orig = falsas();
  crearPartida(orig, 5);
  assert.equal(orig[0].respuestas[0], 'ok0');
  assert.equal(orig[0].correcta, 0);
});

test('misma semilla, mismo orden de respuestas', () => {
  const a = crearPartida(falsas(), 77), b = crearPartida(falsas(), 77);
  assert.deepEqual(a.preguntas.map((q) => q.respuestas), b.preguntas.map((q) => q.respuestas));
});

test('estado inicial', () => {
  const p = crearPartida(falsas(), 1);
  assert.equal(p.indice, 0);
  assert.equal(p.estado, 'jugando');
  assert.deepEqual(p.comodines, { cincuenta: false, llamada: false, publico: false, cambio: false });
  assert.deepEqual(p.eliminadas, []);
  assert.equal(p.elegida, null);
  assert.equal(premioEnJuego(p), 100);
});

test('acertar avanza', () => {
  const p = crearPartida(falsas(), 1);
  assert.equal(elegirRespuesta(p, preguntaActual(p).correcta), true);
  assert.equal(p.estado, 'revelando');
  assert.deepEqual(revelar(p), { correcta: true });
  assert.equal(p.indice, 1);
  assert.equal(p.estado, 'jugando');
  assert.equal(p.elegida, null);
  assert.equal(aciertos(p), 1);
});

test('acertar limpia las eliminadas del 50:50', () => {
  const p = crearPartida(falsas(), 1);
  const c = preguntaActual(p).correcta;
  p.eliminadas = [0, 1, 2, 3].filter((i) => i !== c).slice(0, 2);
  acertar(p);
  assert.deepEqual(p.eliminadas, []);
});

test('ganar', () => {
  const p = jugarHasta(15);
  assert.equal(p.estado, 'ganado');
  assert.equal(aciertos(p), 15);
  assert.equal(premioFinal(p), 1000000);
});

test('fallar en la 3 → 0 €', () => {
  const p = jugarHasta(2); fallar(p);
  assert.equal(p.estado, 'fallado');
  assert.equal(premioFinal(p), 0);
});
test('fallar en la 7 → 1000', () => { const p = jugarHasta(6); fallar(p); assert.equal(premioFinal(p), 1000); });
test('fallar en la 12 → 32000', () => { const p = jugarHasta(11); fallar(p); assert.equal(premioFinal(p), 32000); });
test('fallar en la 5 → 0 (no había superado la 5)', () => { const p = jugarHasta(4); fallar(p); assert.equal(premioFinal(p), 0); });
test('fallar en la 6 → 1000', () => { const p = jugarHasta(5); fallar(p); assert.equal(premioFinal(p), 1000); });

test('plantarse tras 7 aciertos → 4000 (premio de la 7.ª)', () => {
  const p = jugarHasta(7);
  assert.equal(plantarse(p), true);
  assert.equal(p.estado, 'plantado');
  assert.equal(premioFinal(p), 4000);
});

test('plantarse sin aciertos devuelve false', () => {
  const p = crearPartida(falsas(), 1);
  assert.equal(plantarse(p), false);
  assert.equal(p.estado, 'jugando');
});

test('plantarse durante la revelación devuelve false', () => {
  const p = jugarHasta(3);
  elegirRespuesta(p, 0);
  assert.equal(plantarse(p), false);
});

test('doble respuesta ignorada (Review Focus 5)', () => {
  const p = crearPartida(falsas(), 1);
  const c = preguntaActual(p).correcta;
  assert.equal(elegirRespuesta(p, c), true);
  assert.equal(elegirRespuesta(p, (c + 1) % 4), false);
  assert.equal(p.elegida, c);
});

test('elegir en estado fallado devuelve false', () => {
  const p = crearPartida(falsas(), 1);
  fallar(p);
  assert.equal(elegirRespuesta(p, 0), false);
});

test('revelar fuera de revelando no cambia nada', () => {
  const p = crearPartida(falsas(), 1);
  assert.equal(revelar(p), null);
  assert.equal(p.indice, 0);
});

test('no se puede elegir una respuesta eliminada', () => {
  const p = crearPartida(falsas(), 1);
  const c = preguntaActual(p).correcta;
  const mala = (c + 1) % 4;
  p.eliminadas = [mala];
  assert.equal(elegirRespuesta(p, mala), false);
  assert.equal(p.estado, 'jugando');
});

import { premioPorResultado, compararResultados } from '../js/partida.js';

test('premioPorResultado aplica las mismas reglas que premioFinal', () => {
  assert.equal(premioPorResultado(15, 'ganado'), 1000000);
  assert.equal(premioPorResultado(7, 'plantado'), 4000);
  assert.equal(premioPorResultado(0, 'plantado'), 0);
  assert.equal(premioPorResultado(6, 'fallado'), 1000);
  assert.equal(premioPorResultado(11, 'fallado'), 32000);
  assert.equal(premioPorResultado(4, 'fallado'), 0);
});

test('compararResultados: más lejos gana; a igualdad, más premio; si no, empate', () => {
  assert.equal(compararResultados({ aciertos: 9, premio: 1000 }, { aciertos: 7, premio: 4000 }), 1);
  assert.equal(compararResultados({ aciertos: 5, premio: 1000 }, { aciertos: 7, premio: 1000 }), -1);
  assert.equal(compararResultados({ aciertos: 7, premio: 4000 }, { aciertos: 7, premio: 1000 }), 1);
  assert.equal(compararResultados({ aciertos: 7, premio: 1000 }, { aciertos: 7, premio: 1000 }), 0);
});

import { cambiarPregunta } from '../js/partida.js';
import { crearRng } from '../js/aleatorio.js';

test('cambiarPregunta sustituye la actual, baraja y gasta el comodín', () => {
  const p = crearPartida(falsas(), 5);
  acertar(p);
  p.eliminadas = [1, 2];
  const nueva = { id: 'nue001', tema: 'cine', nivel: 2, pregunta: 'Nueva', respuestas: ['bien', 'm1', 'm2', 'm3'], correcta: 0 };
  assert.equal(p.comodines.cambio, false);
  assert.equal(cambiarPregunta(p, nueva, crearRng(3)), true);
  const q = preguntaActual(p);
  assert.equal(q.id, 'nue001');
  assert.equal(q.respuestas[q.correcta], 'bien');
  assert.deepEqual(p.eliminadas, []);
  assert.equal(p.comodines.cambio, true);
  assert.equal(p.indice, 1);
  assert.equal(cambiarPregunta(p, nueva, crearRng(3)), false, 'solo una vez');
});

test('cambiarPregunta no vale tras responder', () => {
  const p = crearPartida(falsas(), 5);
  elegirRespuesta(p, 0);
  assert.equal(cambiarPregunta(p, falsas()[3], crearRng(1)), false);
});
