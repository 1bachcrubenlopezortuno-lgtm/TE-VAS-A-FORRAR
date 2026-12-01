// Voz de Omar con la síntesis de voz del navegador (gratis, sin archivos).
// Si el navegador no tiene voces en español, Omar sigue hablando solo por escrito.

const MASCULINAS = /pablo|alvaro|álvaro|jorge|enrique|diego|carlos|raul|raúl|juan|antonio|dario|darío|google español/i;

/** Elige la mejor voz: español de España y, si puede, una voz masculina conocida. */
export function elegirVoz(voces) {
  const es = (voces ?? []).filter((x) => /^es\b|^es[-_]/i.test(x.lang ?? ''));
  if (es.length === 0) return null;
  const espana = es.filter((x) => /es[-_]ES/i.test(x.lang));
  const grupo = espana.length ? espana : es;
  return grupo.find((x) => MASCULINAS.test(x.name)) ?? grupo[0];
}

/** Quita emojis y símbolos que la voz leería raro. */
export function limpiarParaVoz(texto) {
  return String(texto)
    .replace(/\s*€/g, ' euros')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function crearVoz(almacen) {
  const sintesis = globalThis.speechSynthesis;
  let activa = almacen?.leerVoz?.() ?? true;
  let voz = null;
  const cargar = () => { voz = elegirVoz(sintesis?.getVoices?.() ?? []); };
  if (sintesis) {
    cargar();
    sintesis.addEventListener?.('voiceschanged', cargar);
  }

  return {
    disponible: () => Boolean(sintesis),
    activa: () => activa,
    activar(valor) {
      activa = valor;
      almacen?.guardarVoz?.(valor);
      if (!valor) sintesis?.cancel();
    },
    decir(texto) {
      if (!activa || !sintesis || !texto) return;
      if (!voz) cargar();
      sintesis.cancel();
      const u = new SpeechSynthesisUtterance(limpiarParaVoz(texto));
      u.lang = voz?.lang ?? 'es-ES';
      if (voz) u.voice = voz;
      u.rate = 1.08;
      u.pitch = 0.9;
      sintesis.speak(u);
    },
    callar() { sintesis?.cancel(); },
  };
}
