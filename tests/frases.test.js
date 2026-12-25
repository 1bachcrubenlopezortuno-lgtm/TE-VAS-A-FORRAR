import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearFrasero, momentoPregunta } from '../js/frases.js';
import { amigosActivos } from '../js/personajes.js';
import { validarPreguntas, validarFrases, validarPersonajes, validarTramos } from '../js/validar.js';
import { crearRng } from '../js/aleatorio.js';

test('frasero no repite hasta agotar', () => {
  const f = crearFrasero({ acierto: ['a', 'b', 'c'] }, crearRng(1));
  const r = [f.decir('acierto'), f.decir('acierto'), f.decir('acierto')];
  assert.deepEqual([...r].sort(), ['a', 'b', 'c']);
  assert.ok(['a', 'b', 'c'].includes(f.decir('acierto')));
});

test('frasero sustituye {apodo}, {premio} y {letra}', () => {
  const f = crearFrasero({ x: ['Hola {apodo}, es la {letra} por {premio}'] }, crearRng(1));
  assert.equal(f.decir('x', { apodo: 'Curro', letra: 'B', premio: '1.000 €' }), 'Hola Curro, es la B por 1.000 €');
});

test('frasero: momento inexistente o vacío → cadena vacía', () => {
  const f = crearFrasero({ vacio: [] }, crearRng(1));
  assert.equal(f.decir('nada'), '');
  assert.equal(f.decir('vacio'), '');
});

test('momentoPregunta por tramos', () => {
  assert.equal(momentoPregunta(1), 'preguntaFacil');
  assert.equal(momentoPregunta(5), 'preguntaFacil');
  assert.equal(momentoPregunta(6), 'preguntaMedia');
  assert.equal(momentoPregunta(10), 'preguntaMedia');
  assert.equal(momentoPregunta(11), 'preguntaDificil');
  assert.equal(momentoPregunta(15), 'preguntaDificil');
});

test('amigosActivos devuelve los activos', () => {
  const p = { amigos: [{ id: 'a', activo: true }, { id: 'b', activo: false, provisional: true }] };
  assert.deepEqual(amigosActivos(p).map((a) => a.id), ['a']);
});

test('amigosActivos sin activos devuelve los provisionales', () => {
  const p = { amigos: [{ id: 'a', activo: false }, { id: 'b', activo: false, provisional: true }] };
  assert.deepEqual(amigosActivos(p).map((a) => a.id), ['b']);
});

const buena = (over = {}) => ({ id: 'geo001', tema: 'geografia', nivel: 1, pregunta: '¿?', respuestas: ['a', 'b', 'c', 'd'], correcta: 0, ...over });

test('validarPreguntas acepta una pregunta buena', () => {
  assert.deepEqual(validarPreguntas([buena()]), []);
});
test('validarPreguntas detecta id repetido', () => {
  assert.ok(validarPreguntas([buena(), buena()]).length > 0);
});
test('validarPreguntas detecta id con formato malo', () => {
  assert.ok(validarPreguntas([buena({ id: 'geo1' })]).length > 0);
});
test('validarPreguntas detecta tema desconocido', () => {
  assert.ok(validarPreguntas([buena({ tema: 'astrologia' })]).length > 0);
});
test('validarPreguntas detecta nivel fuera de rango', () => {
  assert.ok(validarPreguntas([buena({ nivel: 16 })]).length > 0);
  assert.ok(validarPreguntas([buena({ nivel: 2.5 })]).length > 0);
});
test('validarPreguntas detecta correcta fuera de rango', () => {
  assert.ok(validarPreguntas([buena({ correcta: 4 })]).length > 0);
});
test('validarPreguntas detecta respuestas repetidas o vacías', () => {
  assert.ok(validarPreguntas([buena({ respuestas: ['a', 'a', 'c', 'd'] })]).length > 0);
  assert.ok(validarPreguntas([buena({ respuestas: ['a', '', 'c', 'd'] })]).length > 0);
  assert.ok(validarPreguntas([buena({ respuestas: ['a', 'b', 'c'] })]).length > 0);
});
test('validarPreguntas detecta pregunta vacía', () => {
  assert.ok(validarPreguntas([buena({ pregunta: '  ' })]).length > 0);
});

test('validarFrases exige todos los momentos con mínimos', () => {
  const ok = Object.fromEntries(['inicioPartida', 'preguntaFacil', 'preguntaMedia', 'preguntaDificil', 'tardar', 'cincuenta',
    'llamada', 'publico', 'cambio', 'acierto', 'fallo', 'finalMalo', 'finalBueno'].map((m) => [m, ['1', '2', '3', '4', '5']]));
  for (const m of ['inicioSupervivencia', 'pierdeVida', 'ultimaVida', 'finalSupervivencia', 'inicioTemas', 'finalTemas', 'record',
    'inicioTrola', 'trolaRacha', 'trolaTiempo', 'finalTrola',
    'inicioQuien', 'quienPrimera', 'finalQuien', 'inicioAntes', 'finalAntes', 'inicioDuelo', 'desempateDuelo', 'finalDuelo']) ok[m] = ['1', '2', '3'];
  for (const m of ['trolaAcierto', 'trolaPicaste', 'trolaDesconfiado', 'quienAcierto', 'quienFallo', 'antesAcierto', 'antesFallo', 'paseDuelo']) ok[m] = ['1', '2', '3', '4', '5'];
  Object.assign(ok, { plantarse: ['1', '2', '3'], ultima: ['1', '2', '3'], victoria: ['1', '2', '3'] });
  assert.deepEqual(validarFrases(ok), []);
  assert.ok(validarFrases({ ...ok, acierto: ['1'] }).length > 0);
  const sin = { ...ok }; delete sin.tardar;
  assert.ok(validarFrases(sin).length > 0);
});

test('validarPersonajes detecta nivel de tema y tema inválidos y frases que faltan', () => {
  const amigo = { id: 'a', nombre: 'A', activo: true, temas: { futbol: 'domina' }, frases: { seguro: ['x'], dudando: ['y'], sinidea: ['z'] } };
  const pres = { nombre: 'P', imagenes: {} };
  assert.deepEqual(validarPersonajes({ presentador: pres, amigos: [amigo] }), []);
  assert.ok(validarPersonajes({ presentador: pres, amigos: [{ ...amigo, temas: { futbol: 'experto' } }] }).length > 0);
  assert.ok(validarPersonajes({ presentador: pres, amigos: [{ ...amigo, temas: { astrologia: 'domina' } }] }).length > 0);
  assert.ok(validarPersonajes({ presentador: pres, amigos: [{ ...amigo, frases: { seguro: ['x'], dudando: [] } }] }).length > 0);
  assert.ok(validarPersonajes({ presentador: pres, amigos: [] }).length > 0);
});

import { momentoFinal } from '../js/frases.js';

test('momentoFinal: plantarse usa sus propias frases', () => {
  assert.equal(momentoFinal('ganado', 15), 'victoria');
  assert.equal(momentoFinal('plantado', 7), 'plantarse');
  assert.equal(momentoFinal('plantado', 12), 'plantarse');
  assert.equal(momentoFinal('fallado', 11), 'finalBueno');
  assert.equal(momentoFinal('fallado', 3), 'finalMalo');
});

test('validarPreguntas avisa si un tramo tiene menos de 5 preguntas', () => {
  const q = (id, nivel) => ({ id, tema: 'bar', nivel, pregunta: '¿?', respuestas: ['a', 'b', 'c', 'd'], correcta: 0 });
  const banco = [];
  for (let n = 1; n <= 10; n++) banco.push(q(`bar${String(n).padStart(3, '0')}`, n));
  banco.push(q('bar011', 11), q('bar012', 14));
  const errores = validarTramos(banco);
  assert.ok(errores.some((e) => e.includes('difíciles')), errores.join('; '));
  assert.ok(!errores.some((e) => e.includes('fáciles')));
});
