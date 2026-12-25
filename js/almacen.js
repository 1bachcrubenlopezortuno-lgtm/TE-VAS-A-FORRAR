// Guardado local en el navegador. Si localStorage no está disponible (modo privado, cuota llena…),
// el juego sigue funcionando sin guardar nada.

import { edadValida } from './edad.js';

const P = 'tvaf:';
const MAX_VISTAS = 2000;

function storagePorDefecto() {
  try { return globalThis.localStorage; } catch { return undefined; }
}

export function crearAlmacen(storage = storagePorDefecto()) {
  const leer = (k) => { try { return storage?.getItem(P + k) ?? null; } catch { return null; } };
  const escribir = (k, v) => { try { storage?.setItem(P + k, v); } catch { /* sin guardado */ } };
  const leerJson = (k) => { try { return JSON.parse(leer(k)); } catch { return null; } };

  return {
    leerApodo: () => leer('apodo') ?? '',
    guardarApodo: (s) => escribir('apodo', s),

    leerEdad: () => edadValida(leer('edad')),
    guardarEdad: (id) => escribir('edad', id),

    leerMejor() {
      const m = leerJson('mejor');
      return m && Number.isFinite(m.premio) && Number.isInteger(m.aciertos) ? { aciertos: m.aciertos, premio: m.premio } : null;
    },
    guardarSiMejor({ aciertos, premio }) {
      const actual = this.leerMejor();
      if (actual && actual.premio >= premio) return false;
      escribir('mejor', JSON.stringify({ aciertos, premio }));
      return true;
    },

    /** Récords de aciertos de los modos nuevos. Claves: 'supervivencia', 'antes' y 'tema:<tema>'; en 'trola' y 'quien' son puntos. */
    leerRecord(clave) {
      const n = leerJson('records')?.[clave];
      return Number.isInteger(n) && n > 0 ? n : 0;
    },
    guardarRecord(clave, n) {
      if (n <= this.leerRecord(clave)) return false;
      const todos = leerJson('records');
      escribir('records', JSON.stringify({ ...(todos && typeof todos === 'object' ? todos : {}), [clave]: n }));
      return true;
    },

    /** Lo que ya ha salido, de más antiguo a más reciente. Los modos con datos propios usan su `modo`. */
    leerVistas(modo) {
      const v = leerJson(modo ? `vistas:${modo}` : 'vistas');
      return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
    },
    anotarVistas(ids, modo) {
      const lista = [...this.leerVistas(modo)].filter((x) => !ids.includes(x)).concat(ids);
      escribir(modo ? `vistas:${modo}` : 'vistas', JSON.stringify(lista.slice(-MAX_VISTAS)));
    },

    leerSilencio: () => leer('silencio') === '1',
    guardarSilencio: (b) => escribir('silencio', b ? '1' : '0'),

    leerVoz: () => leer('voz') !== '0',
    guardarVoz: (b) => escribir('voz', b ? '1' : '0'),
  };
}
