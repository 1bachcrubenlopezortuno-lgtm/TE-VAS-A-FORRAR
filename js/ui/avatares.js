// Personajes provisionales en SVG (cuando no hay imagen) y creación del avatar de un personaje.

const PIELES = ['#f2c29b', '#e0a878', '#c68b59', '#f5d0b0'];
const PELOS = ['#2b1a10', '#5a3720', '#111', '#8a5a2b', '#c9a15a'];
const ROPAS = ['#e8262a', '#1f56d8', '#12823a', '#7b2fbf', '#ff8a00'];

function hash(texto) {
  let h = 0;
  for (const c of String(texto)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h;
}

const BOCAS = {
  neutral: '<path d="M40 70 Q50 76 60 70" stroke="#111" stroke-width="3" fill="none"/>',
  burlon: '<path d="M40 71 Q52 74 62 66" stroke="#111" stroke-width="3" fill="none"/>',
  sorprendido: '<ellipse cx="50" cy="72" rx="6" ry="8" fill="#111"/>',
  contento: '<path d="M38 66 Q50 84 62 66 Z" fill="#111"/>',
  nomelocreo: '<path d="M40 74 Q50 66 60 74" stroke="#111" stroke-width="3" fill="none"/>',
  seguro: '<path d="M38 67 Q50 80 62 67" stroke="#111" stroke-width="3" fill="none"/>',
  dudando: '<path d="M40 72 L60 70" stroke="#111" stroke-width="3"/>',
  sinidea: '<path d="M40 74 Q50 68 60 74" stroke="#111" stroke-width="3" fill="none"/>',
};

const OJOS = {
  sorprendido: '<circle cx="40" cy="52" r="6" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="60" cy="52" r="6" fill="#fff" stroke="#111" stroke-width="2"/><circle cx="40" cy="52" r="2.5" fill="#111"/><circle cx="60" cy="52" r="2.5" fill="#111"/>',
  contento: '<path d="M34 53 Q40 47 46 53 M54 53 Q60 47 66 53" stroke="#111" stroke-width="3" fill="none"/>',
  burlon: '<path d="M34 45 L46 49 M54 43 L66 43" stroke="#111" stroke-width="3"/><circle cx="40" cy="53" r="3" fill="#111"/><circle cx="60" cy="52" r="3" fill="#111"/>',
};
const OJOS_NORMALES = '<circle cx="40" cy="53" r="3.5" fill="#111"/><circle cx="60" cy="53" r="3.5" fill="#111"/>';

/** SVG de cómic con colores fijos según el id y la cara según la expresión. */
export function avatarSvg(id, expresion = 'neutral') {
  const h = hash(id);
  const piel = PIELES[h % PIELES.length];
  const pelo = PELOS[(h >> 3) % PELOS.length];
  const ropa = ROPAS[(h >> 6) % ROPAS.length];
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
  <rect width="100" height="100" fill="#fff"/>
  <path d="M14 100 Q16 80 50 80 Q84 80 86 100 Z" fill="${ropa}" stroke="#111" stroke-width="3"/>
  <ellipse cx="50" cy="55" rx="24" ry="27" fill="${piel}" stroke="#111" stroke-width="3"/>
  <path d="M26 50 Q24 24 50 24 Q76 24 74 50 Q68 34 50 36 Q34 34 26 50 Z" fill="${pelo}" stroke="#111" stroke-width="3"/>
  ${OJOS[expresion] ?? OJOS_NORMALES}
  ${BOCAS[expresion] ?? BOCAS.neutral}
</svg>`;
}

/**
 * Rellena `contenedor` con la imagen del personaje en esa expresión.
 * Si no hay imagen o no carga, usa el SVG provisional.
 */
export function pintarAvatar(contenedor, { id, nombre, imagenes }, expresion) {
  const src = imagenes?.[expresion] ?? imagenes?.neutral ?? imagenes?.seguro;
  contenedor.innerHTML = '';
  if (!src) {
    contenedor.innerHTML = avatarSvg(id ?? nombre, expresion);
    return;
  }
  const img = new Image();
  img.alt = nombre ? `${nombre}` : '';
  img.decoding = 'async';
  img.onerror = () => { contenedor.innerHTML = avatarSvg(id ?? nombre, expresion); };
  img.src = src;
  contenedor.appendChild(img);
}

/** Precarga las imágenes para que el cambio de expresión sea instantáneo. */
export function precargar(personajes) {
  const urls = [
    ...Object.values(personajes?.presentador?.imagenes ?? {}),
    ...(personajes?.amigos ?? []).flatMap((a) => Object.values(a.imagenes ?? {})),
  ];
  for (const u of urls) { const i = new Image(); i.src = u; }
}
