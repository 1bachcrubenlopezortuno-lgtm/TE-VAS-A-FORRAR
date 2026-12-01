// Guardado local en el navegador. Si localStorage no está disponible (modo privado, cuota llena…),
// el juego sigue funcionando sin guardar nada.

const P = 'tvaf:';
const MAX_VISTAS = 300;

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

    leerVistas() {
      const v = leerJson('vistas');
      return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
    },
    anotarVistas(ids) {
      const lista = [...this.leerVistas()].filter((x) => !ids.includes(x)).concat(ids);
      escribir('vistas', JSON.stringify(lista.slice(-MAX_VISTAS)));
    },

    leerSilencio: () => leer('silencio') === '1',
    guardarSilencio: (b) => escribir('silencio', b ? '1' : '0'),

    leerVoz: () => leer('voz') !== '0',
    guardarVoz: (b) => escribir('voz', b ? '1' : '0'),
  };
}
