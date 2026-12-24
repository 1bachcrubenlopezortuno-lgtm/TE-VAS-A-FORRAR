import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { seleccionarAfirmaciones, crearPartidaTrola, afirmacionActual, responderTrola, multiplicador, momentoTrola } from '../js/trola.js';
import { validarAfirmaciones } from '../js/validar.js';
import { crearRng } from '../js/aleatorio.js';
import { TROLA } from '../js/config.js';

const leer = (f) => JSON.parse(readFileSync(new URL(`../datos/${f}`, import.meta.url), 'utf8'));
const banco = leer('preguntas.json');
const afirmaciones = leer('afirmaciones.json');
const elegidas = (semilla = 1, vistas) => seleccionarAfirmaciones(afirmaciones, banco, crearRng(semilla), vistas);
const partida = () => crearPartidaTrola(elegidas(), 1);
const jugar = (p, bien) => responderTrola(p, bien ? afirmacionActual(p).verdad : !afirmacionActual(p).verdad);

test('salen 20 afirmaciones distintas, mitad verdad y mitad trola', () => {
  for (let s = 0; s < 50; s++) {
    const l = elegidas(s);
    assert.equal(l.length, 20);
    assert.equal(new Set(l.map((a) => a.id)).size, 20);
    assert.equal(l.filter((a) => a.verdad).length, 10);
  }
});

test('van de fáciles a difíciles según el reparto', () => {
  const niveles = elegidas(3).map((a) => a.nivel);
  const [f, m] = TROLA.reparto;
  assert.ok(niveles.slice(0, f).every((n) => n <= 5));
  assert.ok(niveles.slice(f, f + m).every((n) => n >= 6 && n <= 10));
  assert.ok(niveles.slice(f + m).every((n) => n >= 11));
});

test('la verdad lleva la respuesta buena y la trola una mala, con su corrección', () => {
  const uno = [{ id: 'geo001', t: 'La capital de España es {}' }];
  const q = [{ id: 'geo001', tema: 'geografia', nivel: 1, pregunta: 'P', respuestas: ['Sevilla', 'Madrid', 'Lugo', 'Vigo'], correcta: 1, curiosidad: 'C' }];
  const vistos = new Set();
  for (let s = 0; s < 40; s++) {
    const [a] = seleccionarAfirmaciones(uno, q, crearRng(s), new Set(), [1, 0, 0]);
    vistos.add(a.verdad);
    assert.equal(a.correccion, 'La capital de España es Madrid.');
    assert.equal(a.texto === a.correccion, a.verdad);
    assert.match(a.texto, /^La capital de España es (Sevilla|Madrid|Lugo|Vigo)\.$/);
    assert.equal(a.curiosidad, 'C');
  }
  assert.equal(vistos.size, 2);
});

test('usa las respuestas adaptadas a la frase si las hay', () => {
  const q = [{ id: 'bar001', tema: 'bar', nivel: 1, pregunta: 'P', respuestas: ['Verde', 'Azul', 'Rojo', 'Rosa'], correcta: 0 }];
  const [a] = seleccionarAfirmaciones([{ id: 'bar001', t: 'La hierba es {}', r: ['verde', 'azul', 'rojo', 'rosa'] }], q, crearRng(1), new Set(), [1, 0, 0]);
  assert.equal(a.correccion, 'La hierba es verde.');
});

test('evita las ya vistas mientras queden otras', () => {
  const vistas = new Set(elegidas(5).map((a) => a.id));
  assert.ok(elegidas(5, vistas).every((a) => !vistas.has(a.id)));
  assert.equal(elegidas(5, new Set(afirmaciones.map((a) => a.id))).length, 20);
});

test('la racha multiplica los puntos hasta el tope y un fallo la corta', () => {
  const p = partida();
  assert.deepEqual([1, 2, 3, 4].map(() => jugar(p, true).puntos), [100, 200, 300, 400]);
  assert.equal(jugar(p, true).puntos, 500);
  assert.equal(jugar(p, true).puntos, 500);
  assert.equal(p.puntos, 2000);
  assert.equal(p.mejorRacha, 6);
  assert.deepEqual(jugar(p, false), { acierto: false, puntos: 0 });
  assert.equal(p.puntos, 2000);
  assert.equal(multiplicador(p), 1);
  assert.equal(jugar(p, true).puntos, 100);
  assert.equal(p.mejorRacha, 6);
});

test('quedarse sin tiempo cuenta como fallo', () => {
  const p = partida();
  jugar(p, true);
  assert.deepEqual(responderTrola(p, null), { acierto: false, puntos: 0 });
  assert.equal(p.racha, 0);
  assert.equal(p.acertadas, 1);
});

test('acaba tras la última y ya no admite respuestas', () => {
  const p = partida();
  for (let i = 0; i < 20; i++) { assert.equal(p.estado, 'jugando'); jugar(p, true); }
  assert.equal(p.estado, 'terminado');
  assert.equal(p.acertadas, 20);
  assert.equal(p.puntos, 100 + 200 + 300 + 400 + 16 * 500);
  assert.equal(responderTrola(p, true), null);
});

test('Omar comenta según lo que ha pasado', () => {
  assert.equal(momentoTrola({ acierto: true, tiempo: true, verdad: true, racha: 2 }), 'trolaAcierto');
  assert.equal(momentoTrola({ acierto: true, tiempo: true, verdad: true, racha: 5 }), 'trolaRacha');
  assert.equal(momentoTrola({ acierto: false, tiempo: true, verdad: false, racha: 0 }), 'trolaPicaste');
  assert.equal(momentoTrola({ acierto: false, tiempo: true, verdad: true, racha: 0 }), 'trolaDesconfiado');
  assert.equal(momentoTrola({ acierto: false, tiempo: false, verdad: true, racha: 0 }), 'trolaTiempo');
});

test('afirmaciones.json valida y da para muchas partidas', () => {
  assert.deepEqual(validarAfirmaciones(afirmaciones, banco), []);
  assert.ok(afirmaciones.length >= 1500, String(afirmaciones.length));
});

test('las respuestas adaptadas siguen siendo las de su pregunta', () => {
  const porId = new Map(banco.map((q) => [q.id, q]));
  for (const a of afirmaciones.filter((x) => x.r)) {
    porId.get(a.id).respuestas.forEach((r, i) => assert.ok(a.r[i].toLowerCase().endsWith(r.toLowerCase()), `${a.id}: ${a.r[i]} / ${r}`));
  }
});

test('ninguna afirmación tiene contracciones mal hechas ni signos de pregunta', () => {
  for (const a of afirmaciones) {
    for (const r of a.r ?? banco.find((q) => q.id === a.id).respuestas) {
      const s = a.t.replace('{}', () => r);
      assert.doesNotMatch(s, /(^|\s)(de|a) el\s|[¿?]|\s{2}|^\p{Ll}/u, `${a.id}: ${s}`);
    }
  }
});

test('validarAfirmaciones detecta errores', () => {
  const q = [{ id: 'geo001' }];
  assert.deepEqual(validarAfirmaciones([{ id: 'geo001', t: 'Es {}' }], q), []);
  assert.ok(validarAfirmaciones([{ id: 'geo999', t: 'Es {}' }], q).length);
  assert.ok(validarAfirmaciones([{ id: 'geo001', t: 'Es' }], q).length);
  assert.ok(validarAfirmaciones([{ id: 'geo001', t: 'Es {} y {}' }], q).length);
  assert.ok(validarAfirmaciones([{ id: 'geo001', t: 'Es {}', r: ['a'] }], q).length);
  assert.ok(validarAfirmaciones([{ id: 'geo001', t: 'Es {}' }, { id: 'geo001', t: 'Es {}' }], q).length);
  assert.ok(validarAfirmaciones(null, q).length);
});

import { tiempoPara } from '../js/trola.js';

test('las frases largas dan más tiempo, con tope', () => {
  assert.equal(tiempoPara('corta'), 7000);
  assert.ok(tiempoPara('x'.repeat(100)) > 7000);
  assert.equal(tiempoPara('x'.repeat(400)), 11000);
});

test('singular y plural concuerdan en las afirmaciones', () => {
  for (const a of afirmaciones) {
    for (const r of a.r ?? banco.find((q) => q.id === a.id).respuestas) {
      assert.doesNotMatch(a.t.replace('{}', () => r), /\b(es|era) (los|las|unos|unas) |^(Los|Las|Unos|Unas) [^«]*? (es|era) |\b1 [a-z]+s\b/, a.id);
    }
  }
});
