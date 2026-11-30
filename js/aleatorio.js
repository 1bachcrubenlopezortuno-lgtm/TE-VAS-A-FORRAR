// Azar con semilla: misma semilla → misma partida (necesario para los retos).

/** Generador mulberry32. Devuelve una función que da números en [0, 1). */
export function crearRng(semilla) {
  let a = semilla >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Copia barajada (Fisher-Yates). No modifica el original. */
export function barajar(arr, rng) {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Un elemento al azar. */
export function elegir(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

/** Semilla nueva de 32 bits sin signo. */
export function semillaNueva() {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0];
}
