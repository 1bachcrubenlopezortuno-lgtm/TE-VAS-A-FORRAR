// Frases de los personajes: sin repetir hasta agotarlas y con huecos {apodo}, {premio}, {letra}.
import { barajar } from './aleatorio.js';

export function crearFrasero(frases, rng) {
  const mazos = {};
  return {
    decir(momento, vars = {}) {
      const todas = frases[momento];
      if (!Array.isArray(todas) || todas.length === 0) return '';
      if (!mazos[momento] || mazos[momento].length === 0) mazos[momento] = barajar(todas, rng);
      const frase = mazos[momento].pop();
      return frase.replace(/\{(apodo|premio|letra)\}/g, (m, k) => (vars[k] ?? m));
    },
  };
}

export function momentoPregunta(nivel) {
  if (nivel <= 5) return 'preguntaFacil';
  if (nivel <= 10) return 'preguntaMedia';
  return 'preguntaDificil';
}

/** Momento de frases del presentador en la pantalla final. */
export function momentoFinal(estado, aciertos) {
  if (estado === 'ganado') return 'victoria';
  if (estado === 'plantado') return 'plantarse';
  return aciertos >= 10 ? 'finalBueno' : 'finalMalo';
}
