// Duelo 1 contra 1: rondas, turnos, puntos y las pruebas de cada modo. Sin DOM.
import { barajar, elegir } from './aleatorio.js';
import { DUELO, TEMAS } from './config.js';
import { filtrarPorEdad } from './edad.js';
import { seleccionarAfirmaciones, tiempoPara } from './trola.js';
import { buscarPareja } from './antes.js';

export const datosModo = (modo) => (modo === 'desempate' ? DUELO.desempate : DUELO.modos[modo]);

/** `eleccion`: 'mezcla' (una ronda de cada modo, en orden al azar) o el nombre de un modo. */
export function crearDuelo(jugadores, eleccion, rng) {
  const modos = eleccion === 'mezcla' ? barajar(Object.keys(DUELO.modos), rng) : Array(DUELO.rondas).fill(eleccion);
  return { modo: 'duelo', jugadores, eleccion, rondas: modos.map((modo) => ({ modo, puntos: [null, null] })), turno: 0, estado: 'jugando' };
}

/** A quién le toca: { ronda, modo, jugador } o null si ya ha acabado. En cada ronda empieza uno distinto. */
export function turnoActual(d) {
  if (d.estado !== 'jugando') return null;
  const ronda = Math.floor(d.turno / 2);
  return { ronda, modo: d.rondas[ronda].modo, jugador: (d.turno + ronda) % 2 };
}

/** Puntos de cada jugador, sin contar los desempates. */
export function totales(d) {
  return [0, 1].map((j) => d.rondas.reduce((suma, r) => suma + (r.modo === 'desempate' ? 0 : r.puntos[j] ?? 0), 0));
}

/** 0, 1 o null si van empatados. */
export function ganador(d) {
  const ultima = d.rondas.at(-1);
  const [a, b] = ultima.modo === 'desempate' ? ultima.puntos : totales(d);
  return a === b ? null : a > b ? 0 : 1;
}

/** Apunta los puntos del turno y pasa al siguiente. Si se acaban las rondas con empate, añade una de desempate. */
export function apuntarTurno(d, puntos) {
  const t = turnoActual(d);
  if (!t) return false;
  d.rondas[t.ronda].puntos[t.jugador] = puntos;
  d.turno++;
  if (d.turno === d.rondas.length * 2) {
    if (ganador(d) === null) d.rondas.push({ modo: 'desempate', puntos: [null, null] });
    else d.estado = 'terminado';
  }
  return true;
}

/** Temas entre los que elige el rival. */
export function temasPosibles(rng, jugados = []) {
  const libres = TEMAS.filter((t) => !jugados.includes(t));
  return barajar(libres.length >= DUELO.temas ? libres : TEMAS, rng).slice(0, DUELO.temas);
}

/** Aplica los filtros de uno en uno y se salta los que dejarían la lista vacía. */
const filtrar = (lista, ...filtros) => filtros.reduce((l, f) => { const r = l.filter(f); return r.length ? r : l; }, lista);

function sacarPreguntas({ niveles, puntos }, tema, { rng, usados, vistas }, banco) {
  const items = [];
  niveles.forEach(([desde, hasta], i) => {
    const posibles = banco.filter((q) => q.nivel >= desde && q.nivel <= hasta && (!tema || q.tema === tema));
    const q = elegir(filtrar(posibles, (x) => !usados.has(x.id), (x) => !vistas.has(x.id), (x) => !items.some((y) => y.tema === x.tema)), rng);
    const orden = barajar([0, 1, 2, 3], rng);
    usados.add(q.id);
    items.push({
      tipo: 'opciones', ids: [q.id], tema: q.tema, nivel: q.nivel, valor: puntos[i], texto: q.pregunta,
      opciones: orden.map((k) => q.respuestas[k]), correcta: orden.indexOf(q.correcta), curiosidad: q.curiosidad,
    });
  });
  return items;
}

/**
 * Prepara las pruebas de un turno. jugada: { edad, tema, rng, usados, vistas: { preguntas, quien, antes } };
 * `usados` lleva lo que ya ha salido en este duelo y se va llenando. datos: { banco, afirmaciones, fichas, hechos }.
 * Cada prueba lleva `ids`, y su `tipo` dice cómo se contesta: 'opciones' (un número), 'trola' (0 verdad, 1 trola),
 * 'antes' (0 o 1) o 'quien' (un nombre).
 */
export function crearTurno(modo, { edad, tema, rng, usados, vistas = {} }, { banco, afirmaciones, fichas, hechos }) {
  const reglas = datosModo(modo);
  const { puntos } = reglas;
  const preguntasVistas = vistas.preguntas ?? new Set();
  let items;
  if (modo === 'trola') {
    const permitidas = new Set(filtrarPorEdad(banco, edad).map((q) => q.id));
    items = seleccionarAfirmaciones(afirmaciones.filter((a) => permitidas.has(a.id) && !usados.has(a.id)), banco, rng, preguntasVistas, reglas.reparto)
      .map((a, i) => ({
        tipo: 'trola', ids: [a.id], tema: a.tema, nivel: a.nivel, valor: puntos[i], texto: a.texto, correccion: a.correccion,
        opciones: ['👍 Verdad', '🤥 Trola'], correcta: a.verdad ? 0 : 1, tiempo: tiempoPara(a.texto),
      }));
  } else if (modo === 'quien') {
    const deEdad = filtrarPorEdad(fichas, edad);
    items = reglas.niveles.map((nivel) => {
      const f = elegir(filtrar(deEdad.filter((x) => x.nivel === nivel), (x) => !usados.has(x.id), (x) => !vistas.quien?.has(x.id)), rng);
      return { tipo: 'quien', ids: [f.id], nivel, nombre: f.nombre, pistas: f.pistas };
    });
  } else if (modo === 'antes') {
    const deEdad = filtrarPorEdad(hechos, edad);
    items = reglas.rondasAntes.map((ronda, i) => {
      const pareja = buscarPareja({ ronda, hechos: deEdad, usados, vistas: vistas.antes ?? new Set(), rng });
      for (const h of pareja) usados.add(h.id);
      return { tipo: 'antes', ids: pareja.map((h) => h.id), valor: puntos[i], hechos: pareja, opciones: pareja.map((h) => h.t), correcta: pareja[0].y < pareja[1].y ? 0 : 1 };
    });
  } else {
    items = sacarPreguntas(reglas, modo === 'temas' ? tema : null, { rng, usados, vistas: preguntasVistas }, filtrarPorEdad(banco, edad));
  }
  for (const id of items.flatMap((i) => i.ids)) usados.add(id);
  return { modo, tema, items, indice: 0, pistas: 1, respondida: false, puntos: 0, acertadas: 0, terminado: false };
}

export function itemActual(t) {
  return t.items[t.indice];
}

/** Lo que vale acertar ahora mismo. */
export function valorItem(t) {
  const item = itemActual(t);
  return item.tipo === 'quien' ? DUELO.modos.quien.puntos[t.pistas - 1] : item.valor;
}

/** Destapa otra pista en «¿Quién soy?». Devuelve false si no se puede. */
export function otraPista(t) {
  const item = itemActual(t);
  if (item.tipo !== 'quien' || t.respondida || t.pistas >= item.pistas.length) return false;
  t.pistas++;
  return true;
}

/** `respuesta`: la posición elegida, el nombre escrito o null si no se contesta. Devuelve { acierto, puntos } o null. */
export function responderTurno(t, respuesta) {
  if (t.respondida || t.terminado) return null;
  const item = itemActual(t);
  const acierto = respuesta === (item.tipo === 'quien' ? item.nombre : item.correcta);
  const puntos = acierto ? valorItem(t) : 0;
  t.respondida = true;
  t.puntos += puntos;
  if (acierto) t.acertadas++;
  t.ultima = t.indice === t.items.length - 1 || Boolean(datosModo(t.modo).fin && !acierto);
  return { acierto, puntos };
}

/** Pasa a la siguiente prueba. Devuelve false si falta contestar o si el turno ha acabado (`terminado`). */
export function siguienteItem(t) {
  if (!t.respondida || t.terminado) return false;
  if (t.ultima) { t.terminado = true; return false; }
  t.indice++;
  t.pistas = 1;
  t.respondida = false;
  return true;
}
