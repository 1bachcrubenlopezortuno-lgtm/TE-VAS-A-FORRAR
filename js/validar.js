// Comprueba que los datos editados a mano están bien. Devuelve errores legibles (vacío = todo bien).
import { TEMAS, TRAMOS, POR_TRAMO, QUIEN } from './config.js';
import { rangoValido } from './edad.js';

export const MOMENTOS = ['inicioPartida', 'preguntaFacil', 'preguntaMedia', 'preguntaDificil', 'tardar', 'cincuenta',
  'llamada', 'publico', 'cambio', 'acierto', 'fallo', 'plantarse', 'ultima', 'victoria', 'finalMalo', 'finalBueno',
  'inicioSupervivencia', 'pierdeVida', 'ultimaVida', 'finalSupervivencia', 'inicioTemas', 'finalTemas', 'record',
  'inicioTrola', 'trolaAcierto', 'trolaRacha', 'trolaPicaste', 'trolaDesconfiado', 'trolaTiempo', 'finalTrola',
  'inicioQuien', 'quienPrimera', 'quienAcierto', 'quienFallo', 'finalQuien',
  'inicioAntes', 'antesAcierto', 'antesFallo', 'finalAntes',
  'inicioDuelo', 'paseDuelo', 'desempateDuelo', 'finalDuelo'];
const MINIMO_REDUCIDO = ['plantarse', 'ultima', 'victoria', 'inicioSupervivencia', 'pierdeVida', 'ultimaVida',
  'finalSupervivencia', 'inicioTemas', 'finalTemas', 'record', 'inicioTrola', 'trolaRacha', 'trolaTiempo', 'finalTrola',
  'inicioQuien', 'quienPrimera', 'finalQuien', 'inicioAntes', 'finalAntes', 'inicioDuelo', 'desempateDuelo', 'finalDuelo'];
const NIVELES_TEMA = ['domina', 'defiende', 'niidea'];
const TONOS = ['seguro', 'dudando', 'sinidea'];

const textoValido = (s) => typeof s === 'string' && s.trim().length > 0;
const errorEdad = (x, d) => (x?.edad === undefined || rangoValido(x.edad) ? [] : [`${d}: «edad» debe ser -29, -49, 30-, 50- o 30-49`]);

export function validarPreguntas(arr) {
  const errores = [];
  if (!Array.isArray(arr)) return ['preguntas.json debe ser una lista'];
  const vistos = new Set();
  arr.forEach((q, i) => {
    const d = `Pregunta ${q?.id ?? `#${i + 1}`}`;
    if (typeof q?.id !== 'string' || !/^[a-z]{3}\d{3}$/.test(q.id)) errores.push(`${d}: id con formato incorrecto (3 letras + 3 cifras, p. ej. geo001)`);
    else if (vistos.has(q.id)) errores.push(`${d}: id repetido`);
    else vistos.add(q.id);
    errores.push(...errorEdad(q, d));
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

/** Fichas de «¿Quién soy?»: cada grupo necesita al menos 4 personajes para que las partidas varíen. */
export function validarFichas(datos) {
  if (!Array.isArray(datos?.grupos) || !Array.isArray(datos?.fichas)) return ['personajes-quien.json debe tener «grupos» y «fichas»'];
  const errores = [];
  const cuenta = new Map(datos.grupos.map((g) => [g.id, 0]));
  const ids = new Set();
  const nombres = new Set();
  datos.fichas.forEach((f, i) => {
    const d = `Personaje ${f?.nombre ?? `#${i + 1}`}`;
    if (!textoValido(f?.id) || ids.has(f.id)) errores.push(`${d}: id vacío o repetido`);
    ids.add(f?.id);
    if (!textoValido(f?.nombre) || nombres.has(f.nombre)) errores.push(`${d}: nombre vacío o repetido`);
    nombres.add(f?.nombre);
    if (cuenta.has(f?.grupo)) cuenta.set(f.grupo, cuenta.get(f.grupo) + 1);
    else errores.push(`${d}: grupo desconocido «${f?.grupo}»`);
    errores.push(...errorEdad(f, d));
    if (![1, 2, 3].includes(f?.nivel)) errores.push(`${d}: el nivel debe ser 1, 2 o 3`);
    if (!Array.isArray(f?.pistas) || f.pistas.length !== QUIEN.puntos.length || !f.pistas.every(textoValido)) errores.push(`${d}: debe tener ${QUIEN.puntos.length} pistas`);
  });
  for (const [id, n] of cuenta) if (n < 4) errores.push(`Personajes: el grupo «${id}» necesita al menos 4`);
  return errores;
}

/** Hechos de «¿Qué fue antes?»: año (negativo si es antes de Cristo), nivel de 1 a 3 y texto. */
export function validarHechos(datos) {
  if (!Array.isArray(datos?.hechos)) return ['hechos.json debe tener una lista «hechos»'];
  const errores = [];
  const ids = new Set();
  const textos = new Set();
  datos.hechos.forEach((h, i) => {
    const d = `Hecho ${h?.id ?? `#${i + 1}`}`;
    if (!textoValido(h?.id) || ids.has(h.id)) errores.push(`${d}: id vacío o repetido`);
    ids.add(h?.id);
    if (!Number.isInteger(h?.y) || h.y === 0) errores.push(`${d}: «y» debe ser un año`);
    errores.push(...errorEdad(h, d));
    if (![1, 2, 3].includes(h?.n)) errores.push(`${d}: el nivel debe ser 1, 2 o 3`);
    if (!textoValido(h?.t) || textos.has(h.t)) errores.push(`${d}: texto vacío o repetido`);
    textos.add(h?.t);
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
