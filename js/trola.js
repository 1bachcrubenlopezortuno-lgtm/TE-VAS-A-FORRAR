// Modo «¿Verdad o trola?»: elige las afirmaciones, lleva los puntos y la racha. Sin DOM.
import { barajar, elegir } from './aleatorio.js';
import { TRAMOS, TROLA } from './config.js';

const cerrar = (frase) => (frase.includes(' = ') ? frase : `${frase}.`);

/**
 * Elige las afirmaciones de una partida, de fáciles a difíciles, mitad verdad y mitad trola.
 * Cada una sale de una pregunta del banco: `t` es la frase con un hueco {} para la respuesta y
 * `r`, si está, las 4 respuestas adaptadas a la frase (minúsculas, artículos…). Prefiere las no vistas.
 */
export function seleccionarAfirmaciones(afirmaciones, banco, rng, vistas = new Set(), reparto = TROLA.reparto) {
  const porId = new Map(banco.map((q) => [q.id, q]));
  const total = reparto.reduce((a, b) => a + b, 0);
  const verdades = Math.floor(total / 2) + (total % 2 && rng() < 0.5 ? 1 : 0);
  const mazo = barajar(Array.from({ length: total }, (_, i) => i < verdades), rng);

  return TRAMOS.flatMap(({ desde, hasta }, i) => {
    const delTramo = barajar(afirmaciones.filter(({ id }) => porId.get(id).nivel >= desde && porId.get(id).nivel <= hasta), rng);
    const nuevas = delTramo.filter((a) => !vistas.has(a.id));
    return [...nuevas, ...delTramo.filter((a) => vistas.has(a.id))].slice(0, reparto[i]);
  }).map((a, i) => {
    const q = porId.get(a.id);
    const respuestas = a.r ?? q.respuestas;
    const verdad = mazo[i];
    const buena = respuestas[q.correcta];
    const dicha = verdad ? buena : elegir(respuestas.filter((_, k) => k !== q.correcta), rng);
    const frase = (r) => cerrar(a.t.replace('{}', () => r));
    return { id: a.id, tema: q.tema, nivel: q.nivel, verdad, texto: frase(dicha), correccion: frase(buena), curiosidad: q.curiosidad };
  });
}

export function crearPartidaTrola(preguntas, semilla) {
  return { modo: 'trola', semilla, preguntas, indice: 0, estado: 'jugando', acertadas: 0, puntos: 0, racha: 0, mejorRacha: 0 };
}

export function afirmacionActual(p) {
  return p.preguntas[p.indice];
}

/** Por cuánto se multiplicará el próximo acierto. */
export function multiplicador(p) {
  return Math.min(TROLA.maxMultiplicador, p.racha + 1);
}

/** `dice`: true = verdad, false = trola, null = se acabó el tiempo. Devuelve { acierto, puntos } o null si ya ha acabado. */
export function responderTrola(p, dice) {
  if (p.estado !== 'jugando') return null;
  const acierto = dice === afirmacionActual(p).verdad;
  const puntos = acierto ? TROLA.puntos * multiplicador(p) : 0;
  p.puntos += puntos;
  p.racha = acierto ? p.racha + 1 : 0;
  p.mejorRacha = Math.max(p.mejorRacha, p.racha);
  if (acierto) p.acertadas++;
  if (p.indice === p.preguntas.length - 1) p.estado = 'terminado';
  else p.indice++;
  return { acierto, puntos };
}

/** Milisegundos para contestar: más si la frase es larga. */
export function tiempoPara(texto) {
  const { minimo, maximo, letrasMinimo, porLetra } = TROLA.tiempo;
  return Math.min(maximo, minimo + Math.max(0, texto.length - letrasMinimo) * porLetra);
}

/** Qué comenta Omar tras una respuesta. `tiempo` es false si no dio tiempo a contestar. */
export function momentoTrola({ acierto, tiempo, verdad, racha }) {
  if (acierto) return racha > 0 && racha % 5 === 0 ? 'trolaRacha' : 'trolaAcierto';
  if (!tiempo) return 'trolaTiempo';
  return verdad ? 'trolaDesconfiado' : 'trolaPicaste';
}
