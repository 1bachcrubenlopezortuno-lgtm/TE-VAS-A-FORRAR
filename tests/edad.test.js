import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valeParaEdad, filtrarPorEdad, edadValida, rangoValido } from '../js/edad.js';
import { EDADES, TEMAS, TRAMOS, REPARTO_TEMA, TROLA, QUIEN, ANTES } from '../js/config.js';
import { crearRng } from '../js/aleatorio.js';
import { seleccionarPreguntas, seleccionarPorTema } from '../js/seleccion.js';
import { seleccionarAfirmaciones } from '../js/trola.js';
import { seleccionarPersonajes } from '../js/quien.js';
import { crearPartidaAntes, elegirAntes, siguienteRonda } from '../js/antes.js';
import { validarPreguntas, validarFichas, validarHechos } from '../js/validar.js';
import { crearAlmacen } from '../js/almacen.js';

const leer = (f) => JSON.parse(readFileSync(new URL(`../datos/${f}.json`, import.meta.url), 'utf8'));
const banco = leer('preguntas');
const afirmaciones = leer('afirmaciones');
const { fichas, grupos } = leer('personajes-quien');
const { hechos } = leer('hechos');
const grupoIds = EDADES.map((e) => e.id);

test('cada rango vale solo para las edades que toca', () => {
  const quienes = (edad) => grupoIds.filter((g) => valeParaEdad({ edad }, g));
  assert.deepEqual(grupoIds, ['todas', 'joven', 'media', 'mayor']);
  assert.deepEqual(quienes(undefined), grupoIds);
  assert.deepEqual(quienes('-49'), ['todas', 'joven', 'media']);
  assert.deepEqual(quienes('30-'), ['todas', 'media', 'mayor']);
  assert.deepEqual(quienes('30-49'), ['todas', 'media']);
  assert.deepEqual(quienes('50-'), ['todas', 'mayor']);
  assert.deepEqual(quienes('-29'), ['todas', 'joven']);
});

test('una edad guardada que no existe se toma como «todas»', () => {
  assert.equal(edadValida('mayor'), 'mayor');
  assert.equal(edadValida('toString'), 'todas');
  assert.equal(edadValida(null), 'todas');
});

test('los rangos mal escritos se detectan al validar los datos', () => {
  for (const r of ['-49', '30-', '30-49', '50-', '-29']) assert.ok(rangoValido(r), r);
  for (const r of ['', '-', '49', '40-', '49-30', 30]) assert.ok(!rangoValido(r), String(r));
  assert.match(validarPreguntas([{ ...banco[0], edad: 'x' }]).join(), /edad/);
  assert.match(validarFichas({ grupos, fichas: [{ ...fichas[0], edad: 'x' }] }).join(), /edad/);
  assert.match(validarHechos({ hechos: [{ ...hechos[0], edad: 'x' }] }).join(), /edad/);
});

test('el almacén recuerda la edad elegida', () => {
  const m = new Map();
  const a = crearAlmacen({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) });
  assert.equal(a.leerEdad(), 'todas');
  a.guardarEdad('mayor');
  assert.equal(a.leerEdad(), 'mayor');
});

test('a los de 50 o más no les sale lo muy actual, y a los jóvenes no les sale la tele de antes', () => {
  const ids = (lista, g) => new Set(filtrarPorEdad(lista, g).map((x) => x.id));
  const mayor = ids(banco, 'mayor');
  const joven = ids(banco, 'joven');
  for (const id of ['int017', 'mus020', 'vid184', 'tel073']) { assert.ok(!mayor.has(id), id); assert.ok(joven.has(id), id); }
  for (const id of ['tel047', 'tel028', 'bar082']) { assert.ok(mayor.has(id), id); assert.ok(!joven.has(id), id); }
  assert.ok(!ids(fichas, 'mayor').has('internet-05'));
  assert.ok(!ids(hechos, 'mayor').has('he1832'));
});

test('con cualquier edad hay de sobra en todos los tramos de todos los temas', () => {
  for (const { id } of EDADES) {
    const b = filtrarPorEdad(banco, id);
    for (const tema of TEMAS) {
      TRAMOS.forEach(({ nombre, desde, hasta }, i) => {
        const n = b.filter((q) => q.tema === tema && q.nivel >= desde && q.nivel <= hasta).length;
        assert.ok(n >= REPARTO_TEMA[i] * 5, `${id}, ${tema}, ${nombre}: ${n}`);
      });
    }
  }
});

test('todos los modos montan una partida completa solo con cosas de esa edad', () => {
  for (const { id } of EDADES) {
    const b = filtrarPorEdad(banco, id);
    const deEdad = new Set(b.map((q) => q.id));
    for (let s = 1; s <= 15; s++) {
      const rng = crearRng(s);
      assert.equal(seleccionarPreguntas(b, rng).length, 15);
      for (const t of TEMAS) assert.equal(seleccionarPorTema(b, t, rng).length, 10);
      const trolas = seleccionarAfirmaciones(filtrarPorEdad(afirmaciones, id, (a) => banco.find((q) => q.id === a.id)), banco, rng);
      assert.equal(trolas.length, TROLA.reparto.reduce((x, y) => x + y, 0));
      assert.ok(trolas.every((a) => deEdad.has(a.id)));
      const quienes = seleccionarPersonajes(filtrarPorEdad(fichas, id), rng);
      assert.equal(quienes.length, QUIEN.reparto.reduce((x, y) => x + y, 0));
      assert.ok(quienes.every((f) => valeParaEdad(f, id)));
      const p = crearPartidaAntes(filtrarPorEdad(hechos, id), rng, s);
      while (p.estado === 'jugando') { elegirAntes(p, p.pareja[0].y < p.pareja[1].y ? 0 : 1); siguienteRonda(p); }
      assert.equal(p.ronda, ANTES.maxRondas);
      assert.ok(p.preguntas.every((h) => valeParaEdad(h, id)));
    }
  }
});
