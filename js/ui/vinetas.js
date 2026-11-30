// Viñetas emergentes de los comodines de llamada y público.
import { NOMBRES_TEMA } from '../config.js';
import { letra } from '../formato.js';
import { pintarAvatar } from './avatares.js';

const dialogo = () => document.getElementById('vineta');
const titulo = () => document.getElementById('vineta-titulo');
const cuerpo = () => document.getElementById('vineta-cuerpo');

let alCerrar = null;

function abrir(texto, html, onClose) {
  titulo().textContent = texto;
  cuerpo().innerHTML = html;
  alCerrar = onClose;
  const d = dialogo();
  if (!d.open) d.showModal();
}

export function prepararVinetas() {
  const d = dialogo();
  document.getElementById('vineta-cerrar').onclick = () => d.close();
  d.addEventListener('close', () => {
    const f = alCerrar;
    alCerrar = null;
    f?.();
  });
}

export function cerrarVineta() {
  if (dialogo().open) dialogo().close();
}

function temasFuertes(amigo) {
  const fuertes = Object.entries(amigo.temas ?? {}).filter(([, n]) => n === 'domina').map(([t]) => NOMBRES_TEMA[t] ?? t);
  return fuertes.length ? `Controla de: ${fuertes.join(', ')}` : 'Un poco de todo… o de nada';
}

/** Lista de amigos para elegir a quién llamar. */
export function abrirLlamada(amigos, alElegir, onClose) {
  abrir('📞 ¿A quién llamas?', '<div class="lista-amigos"></div>', onClose);
  const lista = cuerpo().querySelector('.lista-amigos');
  for (const amigo of amigos) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'amigo-btn';
    b.innerHTML = '<span class="avatar"></span><span><strong></strong><small></small></span>';
    pintarAvatar(b.querySelector('.avatar'), amigo, 'seguro');
    b.querySelector('strong').textContent = amigo.nombre;
    b.querySelector('small').textContent = temasFuertes(amigo);
    b.onclick = () => alElegir(amigo);
    lista.appendChild(b);
  }
  lista.querySelector('button')?.focus();
}

/** Muestra la respuesta del amigo tras un pequeño «ring ring». */
export function mostrarRespuestaLlamada(amigo, { indice, tono }, frase) {
  titulo().textContent = `📞 Llamando a ${amigo.nombre}…`;
  cuerpo().innerHTML = `<div class="presentador llamada-amigo"><div class="avatar"></div>
    <p class="bocadillo"><span class="nombre-personaje"></span><span class="texto timbrando">Ring, ring…</span></p></div>`;
  const avatar = cuerpo().querySelector('.avatar');
  cuerpo().querySelector('.nombre-personaje').textContent = amigo.nombre;
  pintarAvatar(avatar, amigo, 'sorprendido');
  setTimeout(() => {
    const texto = cuerpo().querySelector('.texto');
    if (!texto) return;
    texto.classList.remove('timbrando');
    texto.textContent = frase.replace(/\{letra\}/g, indice === null ? '?' : letra(indice));
    pintarAvatar(avatar, amigo, tono);
    titulo().textContent = `📞 ${amigo.nombre} dice…`;
  }, 1400);
}

/** Gráfico de barras del público. */
export function abrirPublico(porcentajes, onClose) {
  const barras = porcentajes.map((v, i) => `<div class="barra"><span>${v}%</span>
      <div class="relleno-zona"><div class="relleno" data-alto="${v}"></div></div>
      <span class="letra-barra">${letra(i)}</span></div>`).join('');
  abrir('👥 Vota el público', `<p class="caras-publico" aria-hidden="true">🧔👵🧑‍🦱👩🧓👦</p>
    <div class="grafico-publico" role="img" aria-label="${porcentajes.map((v, i) => `${letra(i)}: ${v}%`).join(', ')}">${barras}</div>`, onClose);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    cuerpo().querySelectorAll('.relleno').forEach((r) => { r.style.height = `${r.dataset.alto}%`; });
  }));
  document.getElementById('vineta-cerrar').focus();
}
