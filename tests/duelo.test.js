import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearDuelo, turnoActual, temasPosibles, crearTurno, itemActual, responderTurno, otraPista, siguienteItem, valorItem, apuntarTurno, totales, ganador } from '../js/duelo.js';
import { DUELO, TEMAS } from '../js/config.js';
import { crearRng } from '../js/aleatorio.js';
import { valeParaEdad } from '../js/edad.js';

const leer = (f) => JSON.parse(readFileSync(new URL(`../datos/${f}`, import.meta.url), 'utf8'));
const datos = { banco: leer('preguntas.json'), afirmaciones: leer('afirmaciones.json'), fichas: leer('personajes-quien.json').fichas, hechos: leer('hechos.json').hechos };
const porId = new Map([...datos.banco, ...datos.fichas, ...datos.hechos].map((x) => [x.id, x]));
const MODOS = Object.keys(DUELO.modos);
const jugadores = [{ nombre: 'Ana', edad: 'joven' }, { nombre: 'Berto', edad: 'mayor' }];
const turno = (modo, mas = {}) => crearTurno(modo, { edad: 'todas', tema: 'cine', rng: crearRng(3), usados: new Set(), vistas: {}, ...mas }, datos);
const buena = (item) => (item.tipo === 'quien' ? item.nombre : item.correcta);
const mala = (item) => (item.tipo === 'quien' ? null : (item.correcta + 1) % item.opciones.length);

function jugar(t, acertar = true) {
  for (;;) {
    responderTurno(t, (acertar ? buena : mala)(itemActual(t)));
    if (!siguienteItem(t)) return t;
  }
}

test('la mezcla lleva los seis modos y un modo suelto, tres rondas', () => {
  assert.deepEqual([...crearDuelo(jugadores, 'mezcla', crearRng(1)).rondas.map((r) => r.modo)].sort(), ['antes', 'clasico', 'quien', 'supervivencia', 'temas', 'trola']);
  assert.deepEqual(crearDuelo(jugadores, 'trola', crearRng(1)).rondas.map((r) => r.modo), ['trola', 'trola', 'trola']);
});

test('juegan los dos en cada ronda y se turnan para empezar', () => {
  const d = crearDuelo(jugadores, 'mezcla', crearRng(1));
  const orden = [];
  for (let i = 0; i < 12; i++) { orden.push(turnoActual(d).jugador); apuntarTurno(d, i === 0 ? 100 : 0); }
  assert.deepEqual(orden, [0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0]);
  assert.equal(d.estado, 'terminado');
  assert.deepEqual(totales(d), [100, 0]);
  assert.equal(ganador(d), 0);
  assert.equal(apuntarTurno(d, 100), false);
  assert.equal(turnoActual(d), null);
});

test('un empate se decide a muerte súbita, sin tocar los puntos', () => {
  const d = crearDuelo(jugadores, 'clasico', crearRng(1));
  for (let i = 0; i < 6; i++) apuntarTurno(d, 300);
  assert.equal(turnoActual(d).modo, 'desempate');
  assert.equal(ganador(d), null);
  apuntarTurno(d, 1); apuntarTurno(d, 1);
  assert.equal(turnoActual(d).modo, 'desempate');
  const primero = turnoActual(d).jugador;
  apuntarTurno(d, 0); apuntarTurno(d, 1);
  assert.equal(d.estado, 'terminado');
  assert.equal(ganador(d), 1 - primero);
  assert.deepEqual(totales(d), [900, 900]);
});

test('acertarlo todo da 600 puntos en todos los modos; fallarlo todo, 0', () => {
  for (const modo of MODOS) {
    for (let s = 0; s < 15; s++) {
      assert.equal(jugar(turno(modo, { rng: crearRng(s) })).puntos, 600, modo);
      assert.equal(jugar(turno(modo, { rng: crearRng(s) }), false).puntos, 0, modo);
    }
  }
});

test('no se contesta dos veces ni se pasa sin contestar', () => {
  const t = turno('clasico');
  assert.equal(siguienteItem(t), false);
  assert.deepEqual(responderTurno(t, buena(itemActual(t))), { acierto: true, puntos: 100 });
  assert.equal(responderTurno(t, 0), null);
  assert.equal(t.puntos, 100);
});

test('en supervivencia se acaba al primer fallo', () => {
  const t = turno('supervivencia');
  responderTurno(t, buena(itemActual(t)));
  assert.equal(siguienteItem(t), true);
  responderTurno(t, null);
  assert.equal(siguienteItem(t), false);
  assert.equal(t.terminado, true);
  assert.equal(t.puntos, 100);
});

test('en ¿Quién soy? cada pista baja el valor', () => {
  const t = turno('quien');
  const valores = [valorItem(t)];
  while (otraPista(t)) valores.push(valorItem(t));
  assert.deepEqual(valores, [300, 240, 180, 120, 60]);
  assert.equal(responderTurno(t, itemActual(t).nombre).puntos, 60);
  assert.equal(otraPista(t), false);
  siguienteItem(t);
  assert.equal(valorItem(t), 300);
});

test('las opciones llevan la buena marcada', () => {
  for (const modo of ['clasico', 'temas', 'supervivencia', 'desempate']) {
    for (const i of turno(modo).items) {
      const q = porId.get(i.ids[0]);
      assert.equal(i.opciones[i.correcta], q.respuestas[q.correcta]);
      assert.deepEqual([...i.opciones].sort(), [...q.respuestas].sort());
      if (modo === 'temas') assert.equal(i.tema, 'cine');
    }
  }
  for (const i of turno('antes').items) assert.ok(i.hechos[i.correcta].y < i.hechos[1 - i.correcta].y);
  for (const i of turno('trola').items) assert.equal(i.texto === i.correccion, i.correcta === 0);
});

test('las preguntas van de fáciles a difíciles', () => {
  for (const modo of ['clasico', 'temas', 'supervivencia']) {
    const n = turno(modo).items.map((i) => i.nivel);
    assert.deepEqual(n, [...n].sort((a, b) => a - b));
  }
});

test('en un duelo entero nada se repite y todo es de la edad de cada uno', () => {
  for (const eleccion of ['mezcla', ...MODOS]) {
    for (let s = 0; s < 6; s++) {
      const rng = crearRng(s);
      const d = crearDuelo(jugadores, eleccion, rng);
      const usados = new Set();
      let total = 0;
      while (d.estado !== 'terminado') {
        const { modo, jugador } = turnoActual(d);
        const { edad } = jugadores[jugador];
        const t = crearTurno(modo, { edad, tema: temasPosibles(rng)[0], rng, usados, vistas: {} }, datos);
        for (const id of t.items.flatMap((i) => i.ids)) { total++; assert.ok(valeParaEdad(porId.get(id), edad), `${id} ${edad}`); }
        apuntarTurno(d, jugador ? 0 : 100);
      }
      assert.equal(usados.size, total, eleccion);
    }
  }
});

test('prefiere lo que no ha salido en otras partidas', () => {
  const vistas = new Set(datos.banco.filter((q) => q.id.endsWith('1')).map((q) => q.id));
  for (let s = 0; s < 20; s++) assert.ok(turno('clasico', { rng: crearRng(s), vistas: { preguntas: vistas } }).items.every((i) => !vistas.has(i.ids[0])));
});

test('hay preguntas de cualquier tema para cualquier edad', () => {
  for (const tema of TEMAS) for (const edad of ['joven', 'media', 'mayor']) assert.equal(turno('temas', { tema, edad }).items.length, 3);
});

test('se ofrecen tres temas distintos, sin los ya jugados', () => {
  const ya = TEMAS.slice(0, 9);
  const t = temasPosibles(crearRng(2), ya);
  assert.equal(new Set(t).size, 3);
  assert.ok(t.every((x) => TEMAS.includes(x) && !ya.includes(x)));
});
