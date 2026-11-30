// Enlace de reto: lleva las 15 preguntas, la semilla y el resultado de quien reta.
// Va en el fragmento (#), que nunca llega al servidor.

const ESTADOS = ['fallado', 'plantado', 'ganado'];
const MAX_APODO = 20;

function aBase64Url(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64Url(codigo) {
  const b64 = codigo.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Recorta por puntos de código para no partir emojis. */
export function recortarApodo(apodo) {
  return [...String(apodo)].slice(0, MAX_APODO).join('');
}

export function codificarReto(reto) {
  return aBase64Url(JSON.stringify({
    a: recortarApodo(reto.apodo), c: reto.aciertos, e: reto.estado, s: reto.semilla, q: reto.ids,
  }));
}

export function decodificarReto(texto) {
  try {
    if (!texto || !/^[A-Za-z0-9_-]+$/.test(texto)) return null;
    const o = JSON.parse(deBase64Url(texto));
    const valido = o && typeof o === 'object' && !Array.isArray(o)
      && typeof o.a === 'string'
      && Number.isInteger(o.c) && o.c >= 0 && o.c <= 15
      && ESTADOS.includes(o.e)
      && Number.isInteger(o.s) && o.s >= 0 && o.s <= 0xffffffff
      && Array.isArray(o.q) && o.q.length === 15 && o.q.every((id) => typeof id === 'string' && id.length > 0);
    if (!valido) return null;
    return { apodo: recortarApodo(o.a), aciertos: o.c, estado: o.e, semilla: o.s, ids: o.q };
  } catch {
    return null;
  }
}

export function enlaceReto(baseUrl, reto) {
  return `${baseUrl}#reto=${codificarReto(reto)}`;
}

export function leerRetoDeHash(hash) {
  const m = /^#?reto=([A-Za-z0-9_-]+)$/.exec(hash || '');
  return m ? decodificarReto(m[1]) : null;
}

/** Texto de la comparación con quien te retó: r > 0 ganas, r < 0 pierdes, 0 empate. */
export function textoComparacion(r, apodo, aciertos) {
  const a = `${aciertos} ${aciertos === 1 ? 'acierto' : 'aciertos'}`;
  if (r > 0) return `¡Le has ganado a ${apodo}, que se quedó en ${a}! Ya tienes pa vacilarle.`;
  if (r < 0) return `${apodo} te ha ganado con ${a}. Toca revancha, illo.`;
  return `Empate con ${apodo}: ${a} cada uno. Ni pa ti ni pa mí.`;
}
