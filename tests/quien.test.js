import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seleccionarPersonajes, crearPartidaQuien, personajeActual, valorActual, pedirPista, responderQuien, siguientePersonaje } from '../js/quien.js';
import { validarFichas } from '../js/validar.js';
import { crearRng } from '../js/aleatorio.js';
import { QUIEN } from '../js/config.js';

const datos = JSON.parse(readFileSync(new URL('../datos/personajes-quien.json', import.meta.url), 'utf8'));
const { grupos, fichas } = datos;
const elegidos = (semilla = 1, vistas) => seleccionarPersonajes(fichas, crearRng(semilla), vistas);
const partida = () => crearPartidaQuien(elegidos(), 1);
const simple = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

test('salen 10 personajes distintos, de grupos distintos y de famosos a difíciles', () => {
  for (let s = 0; s < 50; s++) {
    const l = elegidos(s);
    assert.equal(l.length, 10);
    assert.equal(new Set(l.map((x) => x.id)).size, 10);
    assert.equal(new Set(l.map((x) => x.grupo)).size, 10);
    assert.deepEqual(l.map((x) => x.nivel), QUIEN.reparto.flatMap((n, i) => Array(n).fill(i + 1)));
  }
});

test('las 4 opciones son distintas, del mismo grupo, y una es la buena', () => {
  const grupoDe = new Map(fichas.map((f) => [f.nombre, f.grupo]));
  const posiciones = new Set();
  for (let s = 0; s < 50; s++) {
    for (const x of elegidos(s)) {
      assert.equal(new Set(x.opciones).size, 4);
      assert.equal(x.opciones[x.correcta], x.nombre);
      assert.ok(x.opciones.every((o) => grupoDe.get(o) === x.grupo));
      posiciones.add(x.correcta);
    }
  }
  assert.equal(posiciones.size, 4);
});

test('evita los ya vistos y, si no queda otra, repite los que salieron hace más', () => {
  const vistas = new Set(elegidos(5).map((x) => x.id));
  assert.ok(elegidos(5, vistas).every((x) => !vistas.has(x.id)));
  const orden = [...fichas].sort((a, b) => a.grupo.localeCompare(b.grupo) || a.id.localeCompare(b.id));
  const todas = new Set([...orden.slice(100), ...orden.slice(0, 100)].map((x) => x.id));
  const recientes = new Set([...todas].slice(-20));
  assert.ok(elegidos(5, todas).every((x) => !recientes.has(x.id)));
});

test('cada pista baja el valor y no hay más de 5', () => {
  const p = partida();
  assert.equal(valorActual(p), 500);
  const valores = [];
  while (pedirPista(p)) valores.push(valorActual(p));
  assert.deepEqual(valores, [400, 300, 200, 100]);
  assert.equal(p.pistas, 5);
  assert.equal(pedirPista(p), false);
});

test('acertar suma lo que vale en ese momento y fallar no suma nada', () => {
  const p = partida();
  pedirPista(p);
  assert.deepEqual(responderQuien(p, personajeActual(p).correcta), { acierto: true, puntos: 400 });
  assert.equal(responderQuien(p, 0), null, 'no se puede contestar dos veces');
  assert.equal(pedirPista(p), false, 'ni pedir pistas tras contestar');
  siguientePersonaje(p);
  assert.equal(p.pistas, 1);
  assert.deepEqual(responderQuien(p, (personajeActual(p).correcta + 1) % 4), { acierto: false, puntos: 0 });
  assert.equal(p.puntos, 400);
  assert.equal(p.acertadas, 1);
});

test('no se avanza sin contestar y la partida acaba tras el décimo', () => {
  const p = partida();
  assert.equal(siguientePersonaje(p), false);
  assert.equal(p.indice, 0);
  for (let i = 0; i < 10; i++) {
    assert.equal(p.estado, 'jugando');
    responderQuien(p, personajeActual(p).correcta);
    siguientePersonaje(p);
  }
  assert.equal(p.estado, 'terminado');
  assert.equal(p.puntos, 5000);
  assert.equal(p.modo, 'quien');
});

test('las fichas son válidas y hay una gran batería', () => {
  assert.deepEqual(validarFichas(datos), []);
  assert.ok(fichas.length >= 1490, `solo hay ${fichas.length}`);
  for (const g of grupos) assert.ok(fichas.filter((f) => f.grupo === g.id).length >= 8, g.id);
});

test('validarFichas detecta los fallos típicos', () => {
  const f = (i, mas = {}) => ({ id: `a-${i}`, grupo: 'a', nivel: 1, nombre: `N${i}`, pistas: ['1', '2', '3', '4', '5'], ...mas });
  const con = (mas) => validarFichas({ grupos: [{ id: 'a', nombre: 'A' }], fichas: [f(1), f(2), f(3), f(4), f(5, mas)] }).length > 0;
  assert.equal(con({}), false);
  assert.ok(con({ id: 'a-1' }));
  assert.ok(con({ nombre: 'N1' }));
  assert.ok(con({ grupo: 'z' }));
  assert.ok(con({ nivel: 4 }));
  assert.ok(con({ pistas: ['1', '2'] }));
  assert.ok(validarFichas({ grupos: [{ id: 'a', nombre: 'A' }], fichas: [f(1), f(2)] }).length > 0, 'grupo con menos de 4');
  assert.ok(validarFichas(null).length > 0);
});

test('las pistas no dicen el nombre, no se repiten y son cortas', () => {
  // Excepciones pensadas: pistas finales que juegan con el nombre y nombres muy comunes.
  const permitidas = new Set(['Carlos I de España', 'Carlos II de España', 'Mary Shelley', 'Paco de Lucía']);
  for (const x of fichas) {
    assert.equal(new Set(x.pistas).size, 5, x.id);
    const palabras = simple(x.nombre).split(/[^a-z0-9]+/).filter((w) => w.length > 3);
    for (const pista of x.pistas) {
      assert.ok(pista.length <= 90, `${x.nombre}: ${pista}`);
      assert.ok(!/[.,;]$|\s{2}|^\s|\s$/.test(pista), `${x.nombre}: ${pista}`);
      if (permitidas.has(x.nombre)) continue;
      const dichas = simple(pista).split(/[^a-z0-9]+/);
      assert.ok(!palabras.some((w) => dichas.includes(w)), `${x.nombre}: ${pista}`);
    }
  }
});
