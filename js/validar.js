// Comprueba que los datos editados a mano están bien. Devuelve errores legibles (vacío = todo bien).
import { TEMAS, TRAMOS, POR_TRAMO } from './config.js';

export const MOMENTOS = ['inicioPartida', 'preguntaFacil', 'preguntaMedia', 'preguntaDificil', 'tardar', 'cincuenta',
  'llamada', 'publico', 'cambio', 'acierto', 'fallo', 'plantarse', 'ultima', 'victoria', 'finalMalo', 'finalBueno',
  'inicioSupervivencia', 'pierdeVida', 'ultimaVida', 'finalSupervivencia', 'inicioTemas', 'finalTemas', 'record',
  'inicioTrola', 'trolaAcierto', 'trolaRacha', 'trolaPicaste', 'trolaDesconfiado', 'trolaTiempo', 'finalTrola'];
const MINIMO_REDUCIDO = ['plantarse', 'ultima', 'victoria', 'inicioSupervivencia', 'pierdeVida', 'ultimaVida',
  'finalSupervivencia', 'inicioTemas', 'finalTemas', 'record', 'inicioTrola', 'trolaRacha', 'trolaTiempo', 'finalTrola'];
const NIVELES_TEMA = ['domina', 'defiende', 'niidea'];
const TONOS = ['seguro', 'dudando', 'sinidea'];

const textoValido = (s) => typeof s === 'string' && s.trim().length > 0;

export function validarPreguntas(arr) {
  const errores = [];
  if (!Array.isArray(arr)) return ['preguntas.json debe ser una lista'];
  const vistos = new Set();
  arr.forEach((q, i) => {
    const d = `Pregunta ${q?.id ?? `#${i + 1}`}`;
    if (typeof q?.id !== 'string' || !/^[a-z]{3}\d{3}$/.test(q.id)) errores.push(`${d}: id con formato incorrecto (3 letras + 3 cifras, p. ej. geo001)`);
    else if (vistos.has(q.id)) errores.push(`${d}: id repetido`);
    else vistos.add(q.id);
    if (!TEMAS.includes(q?.tema)) errores.push(`${d}: tema desconocido «${q?.tema}»`);
    if (!Number.isInteger(q?.nivel) || q.nivel < 1 || q.nivel > 15) errores.push(`${d}: el nivel debe ser un entero de 1 a 15`);
    if (!textoValido(q?.pregunta)) errores.push(`${d}: falta el texto de la pregunta`);
    const r = q?.respuestas;
    if (!Array.isArray(r) || r.length !== 4) errores.push(`${d}: debe tener exactamente 4 respuestas`);
    else {
      if (!r.every(textoValido)) errores.push(`${d}: hay respuestas vacías`);
      if (new Set(r.map((x) => String(x).trim().toLowerCase())).size !== 4) errores.push(`${d}: hay respuestas repetidas`);
    }
    if (!Number.isInteger(q?.correcta) || q.correcta < 0 || q.correcta > 3) errores.push(`${d}: «correcta» debe ser 0, 1, 2 o 3`);
  });
  return errores;
}

/** Cada tramo de dificultad necesita al menos POR_TRAMO preguntas para poder montar una partida. */
export function validarTramos(arr) {
  if (!Array.isArray(arr)) return [];
  return TRAMOS.flatMap(({ nombre, desde, hasta }) => {
    const n = arr.filter((q) => q?.nivel >= desde && q?.nivel <= hasta).length;
    return n < POR_TRAMO ? [`Preguntas: faltan preguntas ${nombre} (niveles ${desde} a ${hasta}): hay ${n} y hacen falta ${POR_TRAMO}`] : [];
  });
}

/** Afirmaciones de «¿Verdad o trola?»: cada una apunta a una pregunta del banco y tiene un solo hueco {}. */
export function validarAfirmaciones(arr, banco) {
  if (!Array.isArray(arr)) return ['afirmaciones.json debe ser una lista'];
  const errores = [];
  const ids = new Set(banco.map((q) => q.id));
  const vistos = new Set();
  arr.forEach((a, i) => {
    const d = `Afirmación ${a?.id ?? `#${i + 1}`}`;
    if (!ids.has(a?.id)) errores.push(`${d}: no hay ninguna pregunta con ese id`);
    if (vistos.has(a?.id)) errores.push(`${d}: id repetido`);
    vistos.add(a?.id);
    if (!textoValido(a?.t) || a.t.split('{}').length !== 2) errores.push(`${d}: la frase debe tener un hueco {} y solo uno`);
    if (a?.r !== undefined && !(Array.isArray(a.r) && a.r.length === 4 && a.r.every(textoValido))) errores.push(`${d}: «r» debe tener 4 respuestas`);
  });
  return errores;
}

export function validarFrases(obj) {
  const errores = [];
  for (const m of MOMENTOS) {
    const min = MINIMO_REDUCIDO.includes(m) ? 3 : 5;
    const lista = obj?.[m];
    if (!Array.isArray(lista)) errores.push(`Frases: falta el momento «${m}»`);
    else if (lista.filter(textoValido).length < min) errores.push(`Frases: «${m}» necesita al menos ${min} frases`);
  }
  return errores;
}

export function validarPersonajes(obj) {
  const errores = [];
  if (!obj?.presentador || !textoValido(obj.presentador.nombre)) errores.push('Personajes: falta el presentador o su nombre');
  const amigos = obj?.amigos;
  if (!Array.isArray(amigos) || amigos.length === 0) return [...errores, 'Personajes: hace falta al menos un amigo'];
  const ids = new Set();
  for (const a of amigos) {
    const d = `Amigo ${a?.nombre ?? a?.id ?? '?'}`;
    if (!textoValido(a?.id) || ids.has(a.id)) errores.push(`${d}: id vacío o repetido`);
    ids.add(a?.id);
    if (!textoValido(a?.nombre)) errores.push(`${d}: falta el nombre`);
    for (const [tema, nivel] of Object.entries(a?.temas ?? {})) {
      if (!TEMAS.includes(tema)) errores.push(`${d}: tema desconocido «${tema}»`);
      if (!NIVELES_TEMA.includes(nivel)) errores.push(`${d}: «${tema}» debe ser domina, defiende o niidea`);
    }
    for (const t of TONOS) {
      if (!Array.isArray(a?.frases?.[t]) || a.frases[t].filter(textoValido).length === 0) errores.push(`${d}: necesita al menos una frase «${t}»`);
    }
  }
  return errores;
}
