// Efectos y musiquilla originales con Web Audio (sin archivos de audio).
// Si el navegador no tiene Web Audio, todo sigue funcionando en silencio.

export function crearSonido(almacen) {
  let ctx = null;
  let maestro = null;
  let silenciado = almacen?.leerSilencio?.() ?? false;
  let musicaActiva = false;
  let temporizadorMusica = null;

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

  const EFECTOS = {
    clic: () => nota(660, 0, 0.06, { volumen: 0.08 }),
    comodin: () => { nota(523, 0, 0.1); nota(784, 0.08, 0.14); },
    suspense: () => { for (let i = 0; i < 6; i++) nota(110 + i * 8, i * 0.28, 0.22, { tipo: 'triangle', volumen: 0.12 }); },
    acierto: () => { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.09, 0.18, { volumen: 0.12 })); },
    fallo: () => { nota(300, 0, 0.5, { tipo: 'sawtooth', volumen: 0.12, hasta: 80 }); nota(150, 0.15, 0.4, { tipo: 'square', volumen: 0.08, hasta: 60 }); },
  };

  // Bucle de bajo muy suave mientras se juega.
  const BAJO = [110, 110, 131, 98];
  function compas(i) {
    if (!musicaActiva) return;
    nota(BAJO[i % BAJO.length], 0, 0.35, { tipo: 'triangle', volumen: 0.05 });
    temporizadorMusica = setTimeout(() => compas(i + 1), 700);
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
