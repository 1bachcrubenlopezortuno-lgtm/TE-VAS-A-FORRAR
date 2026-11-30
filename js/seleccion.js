// Elige las 15 preguntas de una partida.
import { elegir } from './aleatorio.js';

/** Aplica un filtro; si deja la lista vacía, lo ignora. */
function filtrarSiQueda(lista, cond) {
  const f = lista.filter(cond);
  return f.length > 0 ? f : lista;
}

/**
 * Una pregunta por nivel (1 a 15). Prioridad: no vista > tema distinto al anterior.
 * Si una regla deja el nivel sin preguntas, se relaja.
 */
export function seleccionarPreguntas(banco, rng, vistas = new Set()) {
  const elegidas = [];
  let temaAnterior = null;
  for (let nivel = 1; nivel <= 15; nivel++) {
    const delNivel = banco.filter((q) => q.nivel === nivel);
    if (delNivel.length === 0) throw new Error(`Sin preguntas de nivel ${nivel}`);
    let candidatas = filtrarSiQueda(delNivel, (q) => !vistas.has(q.id));
    candidatas = filtrarSiQueda(candidatas, (q) => q.tema !== temaAnterior);
    const q = elegir(candidatas, rng);
    elegidas.push(q);
    temaAnterior = q.tema;
  }
  return elegidas;
}

/** Busca las preguntas por id, en el mismo orden. null si falta alguna. */
export function buscarPorIds(banco, ids) {
  const porId = new Map(banco.map((q) => [q.id, q]));
  const res = ids.map((id) => porId.get(id));
  return res.every(Boolean) ? res : null;
}
