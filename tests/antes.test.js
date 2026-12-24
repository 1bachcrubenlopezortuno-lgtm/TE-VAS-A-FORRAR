import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearPartidaAntes, elegirAntes, siguienteRonda, etapaDe, anoTexto, anosEntre } from '../js/antes.js';
import { validarHechos } from '../js/validar.js';
import { crearRng } from '../js/aleatorio.js';
import { ANTES } from '../js/config.js';

const datos = JSON.parse(readFileSync(new URL('../datos/hechos.json', import.meta.url), 'utf8'));
const { hechos } = datos;
const partida = (s = 1, vistas) => crearPartidaAntes(hechos, crearRng(s), s, vistas);
const buena = (p) => (p.pareja[0].y < p.pareja[1].y ? 0 : 1);
const distancia = ([a, b]) => Math.abs(a.y - b.y);

test('partida entera sin fallos: 40 rondas, sin repetir hechos y con la línea en orden', () => {
  for (let s = 0; s < 30; s++) {
    const p = partida(s);
    const vistos = new Set();
    while (p.estado === 'jugando') {
      for (const h of p.pareja) { assert.ok(!vistos.has(h.id)); vistos.add(h.id); }
      assert.ok(distancia(p.pareja) >= ANTES.minimo);
      if (p.pareja.some((h) => h.aprox)) assert.ok(distancia(p.pareja) >= ANTES.minimoAprox);
      assert.equal(elegirAntes(p, buena(p)).acierto, true);
      siguienteRonda(p);
    }
    assert.equal(p.estado, 'ganado');
    assert.equal(p.acertadas, ANTES.maxRondas);
    assert.equal(p.linea.length, ANTES.maxRondas * 2);
    assert.ok(p.linea.every((h, i) => i === 0 || p.linea[i - 1].y <= h.y));
    assert.equal(p.preguntas.length, ANTES.maxRondas * 2);
  }
});

test('cada etapa respeta su nivel y su separación, y cada vez están más juntos', () => {
  const sumas = new Map();
  for (let s = 0; s < 30; s++) {
    const p = partida(s);
    while (p.estado === 'jugando') {
      const e = etapaDe(p.ronda);
      const d = distancia(p.pareja);
      assert.ok(p.pareja.every((h) => h.n <= e.nivel), `ronda ${p.ronda}`);
      assert.ok(d >= e.min && d <= e.max, `ronda ${p.ronda}: ${d}`);
      sumas.set(e, [...(sumas.get(e) ?? []), d]);
      elegirAntes(p, buena(p));
      siguienteRonda(p);
    }
  }
  const medias = ANTES.etapas.map((e) => sumas.get(e).reduce((a, b) => a + b, 0) / sumas.get(e).length);
  assert.ok(medias.every((m, i) => i === 0 || m < medias[i - 1]), medias.join(' '));
});

test('la buena sale tanto a la izquierda como a la derecha', () => {
  let izquierda = 0;
  for (let s = 0; s < 200; s++) izquierda += buena(partida(s)) === 0 ? 1 : 0;
  assert.ok(izquierda > 60 && izquierda < 140, String(izquierda));
});

test('fallar quita una vida, no toca la línea y a la tercera se acaba', () => {
  const p = partida();
  for (let i = ANTES.vidas; i > 0; i--) {
    assert.equal(p.vidas, i);
    const r = elegirAntes(p, 1 - buena(p));
    assert.equal(r.acierto, false);
    assert.equal(elegirAntes(p, 0), null, 'no se puede contestar dos veces');
    siguienteRonda(p);
  }
  assert.equal(p.estado, 'fallado');
  assert.deepEqual(p.linea, []);
  assert.equal(siguienteRonda(p), false);
});

test('no se avanza sin contestar', () => {
  const p = partida();
  const antes = p.pareja;
  assert.equal(siguienteRonda(p), false);
  assert.equal(p.pareja, antes);
});

test('prefiere hechos no vistos', () => {
  const vistas = new Set(partida(3).preguntas.map((h) => h.id));
  for (let s = 0; s < 20; s++) assert.ok(partida(s, vistas).pareja.every((h) => !vistas.has(h.id)));
});

test('con pocos hechos afloja las condiciones y, si no quedan, se gana', () => {
  const pocos = [{ id: 'he001', y: 1990, n: 3, t: 'A' }, { id: 'he002', y: 1994, n: 3, t: 'B' }, { id: 'he003', y: 1995, n: 3, t: 'C' }];
  const p = crearPartidaAntes(pocos, crearRng(1), 1);
  assert.ok(distancia(p.pareja) >= 3);
  elegirAntes(p, buena(p));
  siguienteRonda(p);
  assert.equal(p.estado, 'ganado');
});

test('anoTexto', () => {
  assert.equal(anoTexto({ y: 1492 }), '1492');
  assert.equal(anoTexto({ y: -44 }), '44 a. C.');
  assert.equal(anoTexto({ y: 79 }), '79 d. C.');
  assert.equal(anoTexto({ y: -2560, aprox: true }), 'hacia 2560 a. C.');
});

test('los hechos son válidos y hay una batería amplia', () => {
  assert.deepEqual(validarHechos(datos), []);
  assert.ok(hechos.length >= 1700, `solo hay ${hechos.length}`);
});

test('ningún hecho chiva su fecha', () => {
  const permitidos = /Los 300 espartanos|«1984»|9,58/;
  for (const h of hechos) {
    if (!permitidos.test(h.t)) assert.ok(!/\d{3,}|\bsiglo\b/i.test(h.t), h.t);
    assert.ok(h.t.length <= 85 && !/\.$|…|\.\.\./.test(h.t), h.t);
  }
});

test('validarHechos detecta los fallos típicos', () => {
  const h = { id: 'he001', y: 1, n: 1, t: 'A' };
  const con = (mas) => validarHechos({ hechos: [h, { id: 'he002', y: 9, n: 1, t: 'B', ...mas }] }).length > 0;
  assert.equal(con({}), false);
  assert.ok(con({ id: 'he001' }));
  assert.ok(con({ y: '9' }));
  assert.ok(con({ n: 5 }));
  assert.ok(con({ t: '' }));
  assert.ok(con({ t: 'A' }));
  assert.ok(validarHechos(undefined).length > 0);
});

test('los años entre dos hechos no cuentan el año 0, que no existió', () => {
  assert.equal(anosEntre({ y: -218 }, { y: 2005 }), 2222);
  assert.equal(anosEntre({ y: 1 }, { y: -1 }), 1);
  assert.equal(anosEntre({ y: 1930 }, { y: 1984 }), 54);
  assert.equal(anosEntre({ y: -44 }, { y: -218 }), 174);
});
