// Cambia de pantalla.
const IDS = ['inicio', 'juego', 'trola', 'quien', 'antes', 'duelo', 'final'];

export function mostrar(id) {
  for (const p of IDS) document.getElementById(p).hidden = p !== id;
  window.scrollTo({ top: 0 });
  const foco = document.querySelector(`#${id} h1, #${id} .pregunta`);
  if (foco) { foco.setAttribute('tabindex', '-1'); foco.focus({ preventScroll: true }); }
}
