// Comodines simulados. Sin DOM.
import { barajar, elegir } from './aleatorio.js';
import { TRAMOS } from './config.js';

const DISPONIBLES = (eliminadas) => [0, 1, 2, 3].filter((i) => !eliminadas.includes(i));

/** 50:50 → dos índices incorrectos al azar para eliminar. */
export function cincuenta(pregunta, rng) {
  const malas = [0, 1, 2, 3].filter((i) => i !== pregunta.correcta);
  return barajar(malas, rng).slice(0, 2);
}

/** Probabilidad de que el público acierte: 0,92 en el nivel 1 → 0,45 en el 15. */
function pCorrectaPublico(nivel) {
  return 0.92 - (nivel - 1) * (0.47 / 14);
}

/** Reparte `total` en `n` enteros al azar, ninguno por encima de `tope`. */
function repartir(total, n, tope, rng) {
  const pesos = Array.from({ length: n }, () => 0.2 + rng());
  const suma = pesos.reduce((a, b) => a + b, 0);
  const partes = pesos.map((p) => Math.floor((p / suma) * total));
  let resto = total - partes.reduce((a, b) => a + b, 0);
  for (let i = 0; resto > 0; i = (i + 1) % n) { partes[i]++; resto--; }
  // Recortar lo que supere el tope y dárselo a quien tenga hueco.
  let exceso = 0;
  for (let i = 0; i < n; i++) if (partes[i] > tope) { exceso += partes[i] - tope; partes[i] = tope; }
  for (let i = 0; exceso > 0; i = (i + 1) % n) if (partes[i] < tope) { partes[i]++; exceso--; }
  return partes;
}

/** Público → porcentajes enteros (suman 100), 0 en las eliminadas. */
export function publico(pregunta, nivel, rng, eliminadas = []) {
  const disp = DISPONIBLES(eliminadas);
  const malas = disp.filter((i) => i !== pregunta.correcta);
  const ganadora = rng() < pCorrectaPublico(nivel) || malas.length === 0 ? pregunta.correcta : elegir(malas, rng);
  const min = disp.length === 2 ? 55 : 40;
  const w = min + Math.floor(rng() * (70 - min + 1));
  const otras = disp.filter((i) => i !== ganadora);
  const partes = repartir(100 - w, otras.length, w - 1, rng);
  const res = [0, 0, 0, 0];
  res[ganadora] = w;
  otras.forEach((i, k) => { res[i] = partes[k]; });
  return res;
}

const LLAMADA = {
  domina: { base: 0.95, caida: 0.25 },
  defiende: { base: 0.75, caida: 0.45 },
  niidea: { base: 0.35, caida: 0.5 },
};

/** Llamada a un amigo → { indice | null, tono }. Depende de lo que domina el tema y del nivel. */
export function llamada(pregunta, nivel, amigo, rng, eliminadas = []) {
  const dominio = LLAMADA[amigo.temas?.[pregunta.tema]] ? amigo.temas[pregunta.tema] : 'niidea';
  if (dominio === 'niidea' && rng() < 0.5) return { indice: null, tono: 'sinidea' };
  const { base, caida } = LLAMADA[dominio];
  const pAcierto = base * (1 - ((nivel - 1) / 14) * caida);
  const malas = DISPONIBLES(eliminadas).filter((i) => i !== pregunta.correcta);
  const indice = rng() < pAcierto || malas.length === 0 ? pregunta.correcta : elegir(malas, rng);
  return { indice, tono: dominio === 'domina' ? 'seguro' : 'dudando' };
}

/** Cambiar pregunta → otra del mismo nivel que no esté en la partida; si no hay, del mismo tramo; si no, null. */
export function preguntaDeCambio(banco, actual, usadas, rng) {
  const libres = banco.filter((q) => !usadas.has(q.id) && q.id !== actual.id);
  const mismoNivel = libres.filter((q) => q.nivel === actual.nivel);
  if (mismoNivel.length) return elegir(mismoNivel, rng);
  const tramo = TRAMOS.find((t) => actual.nivel >= t.desde && actual.nivel <= t.hasta);
  const delTramo = tramo ? libres.filter((q) => q.nivel >= tramo.desde && q.nivel <= tramo.hasta) : [];
  return delTramo.length ? elegir(delTramo, rng) : null;
}

/** Lo que dice el amigo al ver si su respuesta era buena → { texto, expresion } o null si no hay nada que decir. */
export function comentarioLlamada(amigo, respuesta, correcta, rng) {
  if (respuesta?.indice === null || respuesta?.indice === undefined) return null;
  const acierta = respuesta.indice === correcta;
  const lista = amigo?.frases?.[acierta ? 'acierta' : 'falla'];
  if (!Array.isArray(lista) || lista.length === 0) return null;
  return { texto: elegir(lista, rng), expresion: acierta ? 'contento' : 'sorprendido' };
}
