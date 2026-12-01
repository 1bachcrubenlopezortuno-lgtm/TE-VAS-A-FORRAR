// Efectos y musiquilla originales con Web Audio (sin archivos de audio).
// Si el navegador no tiene Web Audio, todo sigue funcionando en silencio.

export function crearSonido(almacen) {
  let ctx = null;
  let maestro = null;
  let silenciado = almacen?.leerSilencio?.() ?? false;
  let musicaActiva = false;
  let temporizadorMusica = null;
  let nivelTension = 0;
  let ruidoBuffer = null;

  function audio() {
    if (ctx) return ctx;
    const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      maestro = ctx.createGain();
      maestro.gain.value = silenciado ? 0 : 0.5;
      maestro.connect(ctx.destination);
    } catch { ctx = null; }
    return ctx;
  }

  function nota(frecuencia, inicio, duracion, { tipo = 'square', volumen = 0.15, hasta = null } = {}) {
    const c = audio();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const t = c.currentTime + inicio;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(frecuencia, t);
    if (hasta) osc.frequency.exponentialRampToValueAtTime(hasta, t + duracion);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volumen, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    osc.connect(g).connect(maestro);
    osc.start(t);
    osc.stop(t + duracion + 0.02);
  }

  /** Ráfaga de ruido filtrado: aplausos, platillos, «whoosh». */
  function ruido(inicio, duracion, { volumen = 0.1, filtro = 'bandpass', frecuencia = 2000, hasta = null } = {}) {
    const c = audio();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    if (!ruidoBuffer) {
      ruidoBuffer = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const datos = ruidoBuffer.getChannelData(0);
      for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;
    }
    const t = c.currentTime + inicio;
    const src = c.createBufferSource();
    src.buffer = ruidoBuffer;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = filtro;
    f.frequency.setValueAtTime(frecuencia, t);
    if (hasta) f.frequency.exponentialRampToValueAtTime(hasta, t + duracion);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volumen, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
    src.connect(f).connect(g).connect(maestro);
    src.start(t);
    src.stop(t + duracion + 0.02);
  }

  const EFECTOS = {
    clic: () => nota(660, 0, 0.06, { volumen: 0.08 }),
    comodin: () => { nota(523, 0, 0.1); nota(784, 0.08, 0.14); },
    suspense: () => { for (let i = 0; i < 6; i++) nota(110 + i * 8, i * 0.28, 0.22, { tipo: 'triangle', volumen: 0.12 }); },
    acierto: () => { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.09, 0.18, { volumen: 0.12 })); },
    fallo: () => { nota(300, 0, 0.5, { tipo: 'sawtooth', volumen: 0.12, hasta: 80 }); nota(150, 0.15, 0.4, { tipo: 'square', volumen: 0.08, hasta: 60 }); },
    victoria: () => {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => nota(f, i * 0.12, i === 6 ? 0.8 : 0.16, { volumen: 0.12 }));
      for (let i = 0; i < 14; i++) ruido(0.3 + i * 0.09, 0.12, { volumen: 0.05, frecuencia: 1500 + Math.random() * 2000 });
    },
    cambio: () => { ruido(0, 0.35, { volumen: 0.12, frecuencia: 400, hasta: 4000 }); nota(392, 0.1, 0.12); nota(587, 0.2, 0.16); },
    ring: () => { for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) nota(k % 2 ? 1300 : 1100, i * 0.55 + k * 0.04, 0.04, { tipo: 'sine', volumen: 0.07 }); },
    publico: () => { for (let i = 0; i < 18; i++) ruido(i * 0.05, 0.1, { volumen: 0.035, frecuencia: 800 + Math.random() * 1600 }); },
    plantarse: () => { nota(988, 0, 0.08, { tipo: 'triangle' }); nota(1319, 0.08, 0.3, { tipo: 'triangle' }); ruido(0.05, 0.15, { volumen: 0.05, filtro: 'highpass', frecuencia: 5000 }); },
  };

  // Musiquilla de fondo: más rápida y tensa según el tramo (0 fáciles, 1 medias, 2 difíciles).
  const ESTILOS = [
    { paso: 300, bajo: [131, 0, 131, 0, 98, 0, 110, 0], melodia: [523, 0, 659, 0, 784, 0, 659, 0] },
    { paso: 250, bajo: [110, 0, 110, 131, 98, 0, 98, 117], melodia: [440, 0, 0, 523, 0, 0, 494, 0] },
    { paso: 210, bajo: [87, 87, 0, 87, 82, 82, 0, 82], melodia: [0, 0, 0, 0, 0, 0, 0, 0] },
  ];
  function compas(i) {
    if (!musicaActiva) return;
    const e = ESTILOS[nivelTension];
    const k = i % 8;
    if (e.bajo[k]) nota(e.bajo[k], 0, e.paso / 1000 * 0.9, { tipo: 'triangle', volumen: 0.06 });
    if (e.melodia[k]) nota(e.melodia[k], 0, 0.12, { tipo: 'square', volumen: 0.018 });
    if (k % 2 === 0) ruido(0, 0.03, { volumen: 0.012, filtro: 'highpass', frecuencia: 7000 });
    if (nivelTension === 2 && (k === 0 || k === 1)) nota(55, k * 0.12, 0.1, { tipo: 'sine', volumen: 0.12 }); // latido
    temporizadorMusica = setTimeout(() => compas(i + 1), e.paso);
  }

  return {
    efecto(nombre) {
      if (silenciado) return;
      EFECTOS[nombre]?.();
    },
    musica(on) {
      musicaActiva = on;
      clearTimeout(temporizadorMusica);
      if (on && !silenciado) compas(0);
    },
    tension(n) {
      nivelTension = Math.max(0, Math.min(2, n | 0));
    },
    silenciar(valor) {
      silenciado = valor;
      almacen?.guardarSilencio?.(valor);
      if (maestro) maestro.gain.value = valor ? 0 : 0.5;
      clearTimeout(temporizadorMusica);
      if (!valor && musicaActiva) compas(0);
    },
    silenciado: () => silenciado,
  };
}
