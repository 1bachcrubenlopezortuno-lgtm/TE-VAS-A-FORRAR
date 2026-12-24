// Elige las 15 preguntas de una partida.
import { elegir } from './aleatorio.js';
import { TRAMOS, POR_TRAMO, SUPERVIVENCIA, REPARTO_TEMA } from './config.js';

/** Aplica un filtro; si deja la lista vacía, lo ignora. */
function filtrarSiQueda(lista, cond) {
  const f = lista.filter(cond);
  return f.length > 0 ? f : lista;
}

/**
 * 15 preguntas por tramos (ver TRAMOS en config.js): 5 fáciles, 5 medias y 5 difíciles,
 * ordenadas por nivel dentro de cada tramo.
 * Prioridad: no vista > tema distinto a los ya elegidos del tramo y al de la pregunta anterior.
 * Si una regla deja el tramo sin candidatas, se relaja.
 */
export function seleccionarPreguntas(banco, rng, vistas = new Set()) {
  const elegidas = [];
  for (const { nombre, desde, hasta } of TRAMOS) {
    const delTramo = banco.filter((q) => q.nivel >= desde && q.nivel <= hasta);
    if (delTramo.length < POR_TRAMO) throw new Error(`Faltan preguntas ${nombre}: hay ${delTramo.length} y hacen falta ${POR_TRAMO}`);
    const anterior = elegidas.at(-1)?.tema;
    const tramo = [];
    while (tramo.length < POR_TRAMO) {
      const temas = new Set([anterior, ...tramo.map((q) => q.tema)]);
      let candidatas = delTramo.filter((q) => !tramo.includes(q));
      candidatas = filtrarSiQueda(candidatas, (q) => !vistas.has(q.id));
      candidatas = filtrarSiQueda(candidatas, (q) => !temas.has(q.tema));
      tramo.push(elegir(candidatas, rng));
    }
    elegidas.push(...tramo.sort((a, b) => a.nivel - b.nivel));
  }
  return elegidas;
}

/**
 * Orden de preguntas para supervivencia: sube un nivel cada SUPERVIVENCIA.porNivel preguntas y,
 * desde el nivel tope, mezcla las más difíciles. Usa todo el banco, así que en la práctica no se acaba.
 */
export function seleccionarSupervivencia(banco, rng, vistas = new Set()) {
  const { porNivel, tope } = SUPERVIVENCIA;
  const libres = new Set(banco);
  const elegidas = [];
  while (libres.size > 0) {
    const nivel = Math.min(tope, 1 + Math.floor(elegidas.length / porNivel));
    const resto = [...libres];
    let candidatas = resto.filter((q) => (nivel === tope ? q.nivel >= tope : q.nivel === nivel));
    if (candidatas.length === 0) {
      const maximo = Math.max(...resto.map((q) => q.nivel));
      candidatas = resto.filter((q) => q.nivel === maximo);
    }
    candidatas = filtrarSiQueda(candidatas, (q) => !vistas.has(q.id));
    candidatas = filtrarSiQueda(candidatas, (q) => q.tema !== elegidas.at(-1)?.tema);
    const q = elegir(candidatas, rng);
    libres.delete(q);
    elegidas.push(q);
  }
  return elegidas;
}

/** 10 preguntas de un tema (ver REPARTO_TEMA), de fácil a difícil. Prefiere las no vistas. */
export function seleccionarPorTema(banco, tema, rng, vistas = new Set()) {
  return TRAMOS.flatMap(({ nombre, desde, hasta }, i) => {
    let libres = banco.filter((q) => q.tema === tema && q.nivel >= desde && q.nivel <= hasta);
    if (libres.length < REPARTO_TEMA[i]) throw new Error(`Faltan preguntas ${nombre} de ${tema}`);
    const tramo = [];
    while (tramo.length < REPARTO_TEMA[i]) {
      const q = elegir(filtrarSiQueda(libres, (x) => !vistas.has(x.id)), rng);
      libres = libres.filter((x) => x !== q);
      tramo.push(q);
    }
    return tramo.sort((a, b) => a.nivel - b.nivel);
  });
}

/** Busca las preguntas por id, en el mismo orden. null si falta alguna. */
export function buscarPorIds(banco, ids) {
  const porId = new Map(banco.map((q) => [q.id, q]));
  const res = ids.map((id) => porId.get(id));
  return res.every(Boolean) ? res : null;
}
