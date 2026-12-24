// Estado y reglas de una partida. Sin DOM.
import { PREMIOS, SEGUROS, SUPERVIVENCIA } from './config.js';
import { crearRng, barajar } from './aleatorio.js';

function barajarRespuestas(q, rng) {
  const orden = barajar([0, 1, 2, 3], rng);
  return { ...q, respuestas: orden.map((i) => q.respuestas[i]), correcta: orden.indexOf(q.correcta) };
}

/**
 * Crea una partida barajando las respuestas según la semilla. Modos:
 * - 'clasico': 15 preguntas con premios; un fallo la acaba.
 * - 'supervivencia': cada fallo quita una vida; sin vidas, se acaba.
 * - 'temas': se responden todas, se falle o no.
 */
export function crearPartida(preguntas, semilla, { modo = 'clasico' } = {}) {
  const rng = crearRng(semilla);
  const copias = preguntas.map((q) => barajarRespuestas(q, rng));
  return {
    modo,
    vidas: modo === 'supervivencia' ? SUPERVIVENCIA.vidas : null,
    acertadas: 0,
    semilla,
    preguntas: copias,
    indice: 0,
    estado: 'jugando',
    comodines: { cincuenta: false, llamada: false, publico: false, cambio: false },
    eliminadas: [],
    elegida: null,
  };
}

export function preguntaActual(p) {
  return p.preguntas[p.indice];
}

/** Dificultad de la pregunta actual, de 1 a 15. En el clásico la marca la posición. */
export function nivelActual(p) {
  return p.modo === 'clasico' ? p.indice + 1 : preguntaActual(p).nivel;
}

/** Marca una respuesta. Devuelve false si no se puede (otra ya elegida, partida acabada o eliminada). */
export function elegirRespuesta(p, i) {
  if (p.estado !== 'jugando' || p.eliminadas.includes(i) || i < 0 || i > 3) return false;
  p.elegida = i;
  p.estado = 'revelando';
  return true;
}

/** Resuelve la respuesta elegida. Devuelve { correcta } o null si no había nada que revelar. */
export function revelar(p) {
  if (p.estado !== 'revelando') return null;
  const correcta = p.elegida === preguntaActual(p).correcta;
  if (correcta) p.acertadas++;
  else if (p.modo === 'supervivencia') p.vidas--;

  if (!correcta && (p.modo === 'clasico' || p.vidas === 0)) {
    p.estado = 'fallado';
  } else if (p.indice === p.preguntas.length - 1) {
    p.estado = p.modo === 'temas' ? 'terminado' : 'ganado';
  } else {
    p.indice++;
    p.estado = 'jugando';
    p.eliminadas = [];
    p.elegida = null;
  }
  return { correcta };
}

/** Comodín de cambiar pregunta: pone `nueva` en lugar de la actual. Solo una vez y antes de responder. */
export function cambiarPregunta(p, nueva, rng) {
  if (p.estado !== 'jugando' || p.comodines.cambio || !nueva) return false;
  p.preguntas[p.indice] = barajarRespuestas(nueva, rng);
  // En supervivencia la nueva podía estar más adelante: se quita para que no salga dos veces.
  p.preguntas = p.preguntas.filter((q, i) => i <= p.indice || q.id !== nueva.id);
  p.eliminadas = [];
  p.comodines.cambio = true;
  return true;
}

/** Se retira con lo ganado. Solo antes de responder y con al menos un acierto. */
export function plantarse(p) {
  if (p.estado !== 'jugando' || p.indice === 0 || p.modo === 'temas') return false;
  p.estado = 'plantado';
  return true;
}

export function aciertos(p) {
  return p.acertadas;
}

export function premioFinal(p) {
  return premioPorResultado(aciertos(p), p.estado);
}

/** Premio según preguntas acertadas y cómo acabó la partida. */
export function premioPorResultado(n, estado) {
  if (estado === 'ganado') return PREMIOS[PREMIOS.length - 1];
  if (estado === 'plantado') return n > 0 ? PREMIOS[n - 1] : 0;
  const seguro = Math.max(0, ...SEGUROS.filter((s) => s <= n));
  return seguro > 0 ? PREMIOS[seguro - 1] : 0;
}

/** 1 si `a` gana a `b`, -1 si pierde, 0 si empatan. Primero cuenta llegar más lejos; luego el premio. */
export function compararResultados(a, b) {
  if (a.aciertos !== b.aciertos) return a.aciertos > b.aciertos ? 1 : -1;
  if (a.premio !== b.premio) return a.premio > b.premio ? 1 : -1;
  return 0;
}

export function premioEnJuego(p) {
  return PREMIOS[p.indice];
}
