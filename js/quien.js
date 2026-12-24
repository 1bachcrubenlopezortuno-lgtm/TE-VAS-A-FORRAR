// Modo «¿Quién soy?»: elige los personajes, reparte pistas y lleva los puntos. Sin DOM.
import { barajar } from './aleatorio.js';
import { QUIEN } from './config.js';

/** Baraja y pone delante los no vistos; después, los vistos empezando por el que salió hace más. */
function porFrescura(lista, rng, vistas) {
  const orden = new Map([...vistas].map((id, i) => [id, i]));
  return barajar(lista, rng).sort((a, b) => (orden.get(a.id) ?? -1) - (orden.get(b.id) ?? -1));
}

/**
 * Elige los personajes de una partida, de los más famosos a los menos, cada uno de un grupo distinto.
 * Las 3 opciones falsas salen del mismo grupo para que se parezcan a la buena.
 */
export function seleccionarPersonajes(fichas, rng, vistas = new Set(), reparto = QUIEN.reparto) {
  const grupos = new Set();
  return reparto.flatMap((cuantos, i) => {
    const elegidos = [];
    for (const f of porFrescura(fichas.filter((x) => x.nivel === i + 1), rng, vistas)) {
      if (elegidos.length === cuantos) break;
      if (grupos.has(f.grupo)) continue;
      grupos.add(f.grupo);
      elegidos.push(f);
    }
    return elegidos;
  }).map((f) => {
    const falsas = barajar(fichas.filter((x) => x.grupo === f.grupo && x.id !== f.id), rng).slice(0, 3);
    const opciones = barajar([f, ...falsas], rng).map((x) => x.nombre);
    return { ...f, opciones, correcta: opciones.indexOf(f.nombre) };
  });
}

export function crearPartidaQuien(preguntas, semilla) {
  return { modo: 'quien', semilla, preguntas, indice: 0, pistas: 1, respondida: false, puntos: 0, acertadas: 0, aLaPrimera: 0, estado: 'jugando' };
}

export function personajeActual(p) {
  return p.preguntas[p.indice];
}

/** Puntos que da acertar con las pistas que se llevan vistas. */
export function valorActual(p) {
  return QUIEN.puntos[p.pistas - 1];
}

/** Descubre otra pista. Devuelve false si ya no quedan o ya se ha contestado. */
export function pedirPista(p) {
  if (p.respondida || p.pistas >= QUIEN.puntos.length) return false;
  p.pistas++;
  return true;
}

/** Contesta con la opción `i`. Devuelve { acierto, puntos } o null si ya se había contestado. */
export function responderQuien(p, i) {
  if (p.respondida || p.estado !== 'jugando') return null;
  p.respondida = true;
  const acierto = i === personajeActual(p).correcta;
  const puntos = acierto ? valorActual(p) : 0;
  p.puntos += puntos;
  if (acierto) p.acertadas++;
  if (acierto && p.pistas === 1) p.aLaPrimera++;
  return { acierto, puntos };
}

/** Pasa al siguiente personaje o acaba la partida. Devuelve false si falta contestar. */
export function siguientePersonaje(p) {
  if (!p.respondida || p.estado !== 'jugando') return false;
  if (p.indice === p.preguntas.length - 1) { p.estado = 'terminado'; return true; }
  p.indice++;
  p.pistas = 1;
  p.respondida = false;
  return true;
}
