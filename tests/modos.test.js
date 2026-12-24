import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearPartida, elegirRespuesta, revelar, plantarse, aciertos, preguntaActual, cambiarPregunta, nivelActual } from '../js/partida.js';
import { seleccionarSupervivencia, seleccionarPorTema } from '../js/seleccion.js';
import { crearAlmacen } from '../js/almacen.js';
import { crearRng } from '../js/aleatorio.js';
import { TEMAS } from '../js/config.js';

function banco(porCasilla = 2, temas = ['cine', 'futbol', 'bar']) {
  const out = [];
  for (const tema of temas) for (let nivel = 1; nivel <= 15; nivel++) for (let k = 0; k < porCasilla; k++) {
    out.push({ id: `${tema}-${nivel}-${k}`, tema, nivel, pregunta: 'P', respuestas: ['ok', 'x', 'y', 'z'], correcta: 0 });
  }
  return out;
}
const responder = (p, bien) => {
  const c = preguntaActual(p).correcta;
  elegirRespuesta(p, bien ? c : (c + 1) % 4);
  return revelar(p);
};
const supervivencia = () => crearPartida(seleccionarSupervivencia(banco(), crearRng(1)), 1, { modo: 'supervivencia' });
const porTema = () => crearPartida(seleccionarPorTema(banco(), 'cine', crearRng(1)), 1, { modo: 'temas' });

test('la partida normal sigue siendo clásica', () => {
  assert.equal(crearPartida(banco().slice(0, 15), 1).modo, 'clasico');
});

test('supervivencia: empieza con 3 vidas y un fallo quita una y sigue', () => {
  const p = supervivencia();
  assert.equal(p.vidas, 3);
  responder(p, true);
  assert.deepEqual(responder(p, false), { correcta: false });
  assert.equal(p.vidas, 2);
  assert.equal(p.estado, 'jugando');
  assert.equal(p.indice, 2);
  assert.equal(aciertos(p), 1);
});

test('supervivencia: al tercer fallo se acaba y cuentan solo los aciertos', () => {
  const p = supervivencia();
  for (const bien of [true, false, true, false, true, false]) responder(p, bien);
  assert.equal(p.vidas, 0);
  assert.equal(p.estado, 'fallado');
  assert.equal(aciertos(p), 3);
  assert.equal(elegirRespuesta(p, 0), false);
});

test('supervivencia: se puede dejar conservando los aciertos', () => {
  const p = supervivencia();
  responder(p, true); responder(p, false);
  assert.equal(plantarse(p), true);
  assert.equal(aciertos(p), 1);
});

test('supervivencia: si se acaba el banco entero, se gana', () => {
  const p = supervivencia();
  while (p.estado === 'jugando') responder(p, true);
  assert.equal(p.estado, 'ganado');
  assert.equal(aciertos(p), 90);
});

test('supervivencia: la lista no repite, usa todo el banco y se va complicando', () => {
  const l = seleccionarSupervivencia(banco(), crearRng(4));
  assert.equal(l.length, 90);
  assert.equal(new Set(l.map((q) => q.id)).size, 90);
  assert.equal(l[0].nivel, 1);
  for (let i = 0; i < 24; i++) assert.equal(l[i].nivel, 1 + Math.floor(i / 2), `pos ${i}`);
  for (let i = 24; i < 42; i++) assert.ok(l[i].nivel >= 13, `pos ${i}`);
});

test('supervivencia: prefiere las no vistas y no repite tema seguido', () => {
  const b = banco();
  const vistas = new Set(b.filter((q) => q.id.endsWith('-0')).map((q) => q.id));
  const l = seleccionarSupervivencia(b, crearRng(2), vistas).slice(0, 20);
  assert.ok(l.every((q) => !vistas.has(q.id)));
  for (let i = 1; i < 20; i++) assert.notEqual(l[i].tema, l[i - 1].tema);
});

test('cambiar pregunta por una que venía después no la repite', () => {
  const p = supervivencia();
  const futura = p.preguntas[10];
  assert.equal(cambiarPregunta(p, futura, crearRng(1)), true);
  assert.equal(p.preguntas.filter((q) => q.id === futura.id).length, 1);
  assert.equal(preguntaActual(p).id, futura.id);
});

test('por temas: 10 preguntas del tema, de fácil a difícil y sin repetir', () => {
  const l = seleccionarPorTema(banco(), 'cine', crearRng(3));
  assert.equal(l.length, 10);
  assert.equal(new Set(l.map((q) => q.id)).size, 10);
  assert.ok(l.every((q) => q.tema === 'cine'));
  for (let i = 1; i < 10; i++) assert.ok(l[i].nivel >= l[i - 1].nivel);
  assert.equal(l.filter((q) => q.nivel <= 5).length, 4);
  assert.equal(l.filter((q) => q.nivel >= 11).length, 3);
});

test('por temas: fallar no acaba la partida; tras la décima, terminado', () => {
  const p = porTema();
  for (let i = 0; i < 10; i++) { assert.equal(p.estado, 'jugando'); responder(p, i % 2 === 0); }
  assert.equal(p.estado, 'terminado');
  assert.equal(aciertos(p), 5);
});

test('por temas: no hay plantarse', () => {
  const p = porTema();
  responder(p, true);
  assert.equal(plantarse(p), false);
});

test('nivelActual: en clásico manda la posición; en los demás, la pregunta', () => {
  const c = crearPartida(banco().slice(10, 25), 1);
  assert.equal(nivelActual(c), 1);
  const s = supervivencia();
  for (let i = 0; i < 6; i++) responder(s, true);
  assert.equal(nivelActual(s), 4);
});

test('récords: uno por clave, solo suben y el 0 no cuenta', () => {
  const m = new Map();
  const a = crearAlmacen({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) });
  assert.equal(a.leerRecord('supervivencia'), 0);
  assert.equal(a.guardarRecord('supervivencia', 0), false);
  assert.equal(a.guardarRecord('supervivencia', 12), true);
  assert.equal(a.guardarRecord('supervivencia', 12), false);
  assert.equal(a.guardarRecord('tema:cine', 7), true);
  assert.equal(a.leerRecord('supervivencia'), 12);
  assert.equal(a.leerRecord('tema:cine'), 7);
  assert.equal(a.leerRecord('tema:futbol'), 0);
});

test('récords: datos corruptos o sin almacenamiento dan 0', () => {
  assert.equal(crearAlmacen({ getItem: () => '[1', setItem() {} }).leerRecord('supervivencia'), 0);
  assert.equal(crearAlmacen({ getItem: () => '{"supervivencia":"x"}', setItem() {} }).leerRecord('supervivencia'), 0);
  assert.doesNotThrow(() => crearAlmacen(undefined).guardarRecord('supervivencia', 3));
});

test('el banco real da para jugar todos los temas', async () => {
  const { readFileSync } = await import('node:fs');
  const real = JSON.parse(readFileSync(new URL('../datos/preguntas.json', import.meta.url), 'utf8'));
  for (const t of TEMAS) assert.equal(seleccionarPorTema(real, t, crearRng(9)).length, 10, t);
});
