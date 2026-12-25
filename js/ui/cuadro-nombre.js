// Cuadro para escribir un nombre, con posibles respuestas debajo. Lo usan «¿Quién soy?» y el duelo.

/** Las pantallas táctiles no se enfocan solas: el teclado taparía las pistas. */
export const conRaton = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Todo son elementos salvo `buscador` (ver buscador.js) y `alElegir(nombre)`. Devuelve { limpiar }. */
export function crearCuadroNombre({ form, cuadro, lista, pega, buscador, alElegir }) {
  let sugeridos = [];
  let marcada = -1;

  function marcar(i) {
    marcada = i;
    [...lista.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) cuadro.setAttribute('aria-activedescendant', lista.children[i].id);
    else cuadro.removeAttribute('aria-activedescendant');
  }

  function pintar(cuales) {
    sugeridos = cuales;
    lista.replaceChildren(...cuales.map((nombre, i) => {
      const li = document.createElement('li');
      li.id = `${lista.id}-${i}`;
      li.setAttribute('role', 'option');
      li.textContent = nombre;
      li.onclick = () => elegir(nombre);
      return li;
    }));
    lista.hidden = !cuales.length;
    if (cuales.length && conRaton()) lista.scrollIntoView({ block: 'nearest' });
    cuadro.setAttribute('aria-expanded', String(cuales.length > 0));
    marcar(-1);
  }

  function elegir(nombre) {
    pintar([]);
    alElegir(nombre);
  }

  /** Si lo escrito no deja claro un nombre, avisa y no gasta el intento. */
  function responder() {
    if (marcada >= 0) { elegir(sugeridos[marcada]); return; }
    const posibles = buscador.resolver(cuadro.value);
    if (posibles.length === 1) { elegir(posibles[0]); return; }
    pintar(buscador.sugerir(cuadro.value));
    pega.textContent = !cuadro.value.trim() ? 'Escribe un nombre.'
      : posibles.length ? 'Hay varios que se llaman así: elige uno de la lista o escribe algo más.'
        : sugeridos.length ? '¿Es alguno de estos? Elige uno o sigue escribiendo.'
          : 'Ese nombre no está en el juego. Prueba con otro: no pierdes el intento.';
    cuadro.focus({ preventScroll: true });
  }

  cuadro.oninput = () => { pega.textContent = ''; pintar(buscador.sugerir(cuadro.value)); };
  cuadro.onkeydown = (ev) => {
    if (ev.key === 'Escape') pintar([]);
    if (!sugeridos.length || !['ArrowDown', 'ArrowUp'].includes(ev.key)) return;
    ev.preventDefault();
    const n = sugeridos.length;
    marcar(ev.key === 'ArrowDown' ? (marcada + 1) % n : (marcada <= 0 ? n : marcada) - 1);
  };
  cuadro.onfocus = () => { if (!conRaton()) setTimeout(() => cuadro.scrollIntoView({ block: 'start' }), 300); };
  form.onsubmit = (ev) => { ev.preventDefault(); responder(); };

  return { limpiar() { cuadro.value = ''; pega.textContent = ''; pintar([]); } };
}
