// Tarjeta de resultado de 1080×1080 para compartir en redes o por WhatsApp.
import { euros } from './formato.js';

const FUENTE = '"Arial Black", "Impact", system-ui, sans-serif';

function lineas(ctx, texto, ancho) {
  const palabras = String(texto).split(/\s+/);
  const res = [];
  let actual = '';
  for (const p of palabras) {
    const prueba = actual ? `${actual} ${p}` : p;
    if (ctx.measureText(prueba).width > ancho && actual) { res.push(actual); actual = p; } else actual = prueba;
  }
  if (actual) res.push(actual);
  return res;
}

function textoContorno(ctx, texto, x, y, relleno, grosor = 10) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = grosor;
  ctx.strokeStyle = '#111';
  ctx.strokeText(texto, x, y);
  ctx.fillStyle = relleno;
  ctx.fillText(texto, x, y);
}

/** Textos de la tarjeta en el modo clásico. */
export function textosClasico({ aciertos, premio, estado }) {
  return {
    grande: euros(premio),
    malo: estado === 'fallado' && premio === 0,
    resumen: estado === 'ganado' ? '¡15 de 15! ¡MILLONARIO!' : `${aciertos} de 15 acertadas`,
    nota: estado === 'plantado' ? 'Se plantó a tiempo' : estado === 'fallado' ? 'Cayó con todo el equipo' : 'Leyenda absoluta',
  };
}

/** Dibuja la tarjeta en `canvas` (lo redimensiona a 1080×1080). */
export function dibujarTarjeta(canvas, { apodo, frase, grande, malo = false, resumen, nota }) {
  const S = 1080;
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  // Fondo amarillo con rayos y puntos de cómic
  ctx.fillStyle = '#ffd83d';
  ctx.fillRect(0, 0, S, S);
  ctx.save();
  ctx.translate(S / 2, S / 2);
  ctx.fillStyle = '#ffc400';
  for (let i = 0; i < 24; i += 2) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, S, (i * Math.PI) / 12, ((i + 1) * Math.PI) / 12);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < S; y += 28) for (let x = (y / 28) % 2 ? 14 : 0; x < S; x += 28) {
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }

  // Marco
  ctx.lineWidth = 24;
  ctx.strokeStyle = '#111';
  ctx.strokeRect(12, 12, S - 24, S - 24);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Logo
  ctx.font = `90px ${FUENTE}`;
  textoContorno(ctx, '¿TE VAS A', S / 2, 140, '#fff', 14);
  ctx.font = `120px ${FUENTE}`;
  textoContorno(ctx, 'FORRAR?', S / 2, 250, '#e8262a', 16);

  // Viñeta blanca central
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(110, 340, S - 220, 470, 40);
  ctx.fill();
  ctx.stroke();

  ctx.font = `64px ${FUENTE}`;
  ctx.fillStyle = '#111';
  ctx.fillText(String(apodo).toUpperCase(), S / 2, 420);

  // El texto grande encoge hasta caber en la viñeta
  for (let px = 150; px >= 60; px -= 6) {
    ctx.font = `${px}px ${FUENTE}`;
    if (ctx.measureText(grande).width <= S - 300) break;
  }
  textoContorno(ctx, grande, S / 2, 560, malo ? '#e8262a' : '#12823a', 14);

  ctx.font = `48px ${FUENTE}`;
  ctx.fillStyle = '#111';
  ctx.fillText(resumen, S / 2, 690);
  ctx.font = '36px system-ui, sans-serif';
  ctx.fillText(nota, S / 2, 760);

  // Bocadillo con la frase del presentador
  ctx.font = 'italic 40px system-ui, sans-serif';
  const ls = lineas(ctx, `«${frase}»`, S - 260).slice(0, 2);
  ctx.fillStyle = '#111';
  ls.forEach((l, i) => ctx.fillText(l, S / 2, 880 + i * 52));

  ctx.font = `40px ${FUENTE}`;
  textoContorno(ctx, '¿ME SUPERAS?', S / 2, 1010, '#fff', 8);
  return canvas;
}

/** Devuelve la tarjeta como Blob PNG. */
export function tarjetaComoBlob(canvas) {
  return new Promise((ok) => canvas.toBlob((b) => ok(b), 'image/png'));
}
