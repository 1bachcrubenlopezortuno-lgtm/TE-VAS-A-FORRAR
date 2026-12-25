// Modo «¿Qué fue antes?»: empareja hechos, lleva las vidas y ordena la línea del tiempo. Sin DOM.
import { barajar } from './aleatorio.js';
import { ANTES } from './config.js';

/** Etapa de dificultad que toca en una ronda (empieza en 1). */
export function etapaDe(ronda) {
  return ANTES.etapas.find((e) => ronda <= e.hasta);
}

/**
 * Busca dos hechos sin usar que cumplan la etapa. Si no hay, afloja el nivel y luego la separación.
 * De `p` usa { ronda, hechos, usados, vistas, rng }.
 */
export function buscarPareja(p) {
  const { nivel, min, max } = etapaDe(p.ronda);
  const libres = barajar(p.hechos.filter((h) => !p.usados.has(h.id)), p.rng);
  const orden = [...libres.filter((h) => !p.vistas.has(h.id)), ...libres.filter((h) => p.vistas.has(h.id))];
  const intentos = [[nivel, min, max], [3, min, max], [3, ANTES.minimo, Infinity]];
  for (const [n, lo, hi] of intentos) {
    const lista = orden.filter((h) => h.n <= n);
    for (const a of lista) {
      const b = lista.find((x) => {
        const d = Math.abs(a.y - x.y);
        // Con fechas aproximadas hace falta mucha separación para que no haya discusión.
        const minimo = a.aprox || x.aprox ? Math.max(lo, ANTES.minimoAprox) : lo;
        return d >= minimo && d <= hi;
      });
      if (b) return p.rng() < 0.5 ? [a, b] : [b, a];
    }
  }
  return null;
}

function repartir(p) {
  p.pareja = buscarPareja(p);
  p.respondida = false;
  if (!p.pareja) { p.estado = 'ganado'; return; }
  for (const h of p.pareja) p.usados.add(h.id);
  p.preguntas.push(...p.pareja);
}

/** `preguntas` guarda los hechos que van saliendo; `linea`, los acertados en orden. */
export function crearPartidaAntes(hechos, rng, semilla, vistas = new Set()) {
  const p = {
    modo: 'antes', semilla, hechos, rng, vistas, usados: new Set(), preguntas: [], linea: [],
    ronda: 1, vidas: ANTES.vidas, acertadas: 0, pareja: null, respondida: false, estado: 'jugando',
  };
  repartir(p);
  return p;
}

/** Elige el hecho `i` (0 o 1) como el más antiguo. Devuelve { acierto, primero } o null si ya se había contestado. */
export function elegirAntes(p, i) {
  if (p.respondida || p.estado !== 'jugando') return null;
  p.respondida = true;
  const primero = p.pareja[0].y < p.pareja[1].y ? 0 : 1;
  const acierto = i === primero;
  if (acierto) {
    p.acertadas++;
    p.linea = [...p.linea, ...p.pareja].sort((a, b) => a.y - b.y);
  } else p.vidas--;
  return { acierto, primero };
}

/** Pasa a la siguiente ronda o acaba la partida. Devuelve false si falta contestar o ya ha acabado. */
export function siguienteRonda(p) {
  if (!p.respondida || p.estado !== 'jugando') return false;
  if (p.vidas === 0) p.estado = 'fallado';
  else if (p.ronda === ANTES.maxRondas) p.estado = 'ganado';
  else { p.ronda++; repartir(p); }
  return true;
}

/** Año de un hecho para enseñarlo: «1492», «44 a. C.», «79 d. C.», «hacia 2560 a. C.». */
export function anoTexto({ y, aprox }) {
  const ano = y < 0 ? `${-y} a. C.` : y < 100 ? `${y} d. C.` : String(y);
  return aprox ? `hacia ${ano}` : ano;
}

/** Años que separan dos hechos. Del 1 a. C. se pasa al 1 d. C.: no hubo año 0. */
export function anosEntre(a, b) {
  return Math.abs(a.y - b.y) - (a.y < 0 !== b.y < 0 ? 1 : 0);
}
