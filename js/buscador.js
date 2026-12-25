// Busca personajes por lo que se va escribiendo, sin fijarse en tildes, mayúsculas ni signos. Sin DOM.
const ARTICULOS = new Set(['el', 'la', 'los', 'las', 'the']);

const enPalabras = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/['’]/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];

/** Palabras de lo escrito, sin artículos salvo que no haya otra cosa. */
function leer(texto) {
  const todas = enPalabras(texto);
  const utiles = todas.filter((w) => !ARTICULOS.has(w));
  return utiles.length ? utiles : todas;
}

/** Erratas entre lo escrito y el principio de una palabra (letras de más, de menos o cambiadas). */
function erratas(escrito, palabra) {
  let fila = Array.from({ length: palabra.length + 1 }, (_, j) => j);
  for (let i = 1; i <= escrito.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= palabra.length; j++) {
      nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (escrito[i - 1] === palabra[j - 1] ? 0 : 1));
    }
    fila = nueva;
  }
  return Math.min(...fila);
}

export function crearBuscador(nombres, maximo = 5) {
  const lista = nombres.map((nombre) => {
    const palabras = enPalabras(nombre);
    // Todo junto desde cada palabra, para «spiderman» o «acdc».
    return { nombre, palabras, juntas: palabras.map((_, i) => palabras.slice(i).join('')), clave: leer(nombre).join('') };
  });
  const completas = (x, q) => q.every((w) => x.palabras.includes(w)) || x.juntas.includes(q.join(''));

  /** Nombres que contienen, enteras, todas las palabras escritas: uno es respuesta; varios, hay que elegir. */
  function resolver(texto) {
    const q = leer(texto);
    return q.length ? lista.filter((x) => completas(x, q)).map((x) => x.nombre) : [];
  }

  /** Hasta `maximo` nombres para lo escrito, del más parecido al menos. */
  function sugerir(texto) {
    const q = leer(texto);
    const junto = q.join('');
    if (!junto) return [];
    const puntuar = (x) => {
      if (x.clave === junto) return 0;
      if (completas(x, q)) return 1;
      if (junto.length < 2) return Infinity;
      if (x.clave.startsWith(junto)) return 2;
      return q.every((w) => x.palabras.some((v) => v.startsWith(w))) || x.juntas.some((j) => j.startsWith(junto)) ? 3 : Infinity;
    };
    const conErratas = (x) => {
      let suma = 0;
      for (const w of q) {
        const e = Math.min(...x.palabras.map((v) => erratas(w, v)));
        if (e > (w.length >= 8 ? 2 : w.length >= 5 ? 1 : 0)) return Infinity;
        suma += e;
      }
      return suma;
    };
    const ordenar = (nota) => lista.map((x) => [nota(x), x.nombre]).filter(([n]) => n < Infinity)
      .sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1], 'es')).slice(0, maximo).map(([, n]) => n);
    const seguros = ordenar(puntuar);
    return seguros.length || junto.length < 5 ? seguros : ordenar(conErratas);
  }

  return { sugerir, resolver };
}
