// Pantalla del modo «¿Quién soy?»: pistas que se van destapando y un cuadro para escribir el nombre, con sugerencias.
import { personajeActual, valorActual, pedirPista, responderQuien, siguientePersonaje } from '../quien.js';
import { crearBuscador } from '../buscador.js';
import { QUIEN } from '../config.js';
import { puntos as conPuntos } from '../formato.js';
import { lanzarOnomatopeya } from './juego.js';

const $ = (id) => document.getElementById(id);

/** deps: { nombres, presentador, hablar, sonido, apodo, alTerminar(p), alSalir(p) } */
export function iniciarQuien(p, deps) {
  const { nombres, presentador, hablar, sonido, apodo, alTerminar, alSalir } = deps;
  const vars = { apodo };
  const buscador = crearBuscador(nombres);
  const cuadro = $('quien-texto');
  const lista = $('quien-sugerencias');
  // En pantallas táctiles no se enfoca solo: el teclado taparía las pistas.
  const conRaton = matchMedia('(hover: hover) and (pointer: fine)').matches;
  let sugeridos = [];
  let marcada = -1;

  function pintarMarcador() {
    $('quien-numero').textContent = `${p.indice + 1} de ${p.preguntas.length}`;
    const texto = conPuntos(p.puntos);
    $('quien-puntos').textContent = `⭐ ${texto.split(' ')[0]}`;
    $('quien-puntos').setAttribute('aria-label', texto);
  }

  /** Las pistas sin destapar ocupan su sitio, para que nada se mueva al pedir otra. */
  function pintarPistas() {
    const todas = p.respondida;
    $('quien-pistas').replaceChildren(...personajeActual(p).pistas.map((texto, i) => {
      const li = document.createElement('li');
      const vista = i < p.pistas;
      li.textContent = vista || todas ? texto : `🔒 ${QUIEN.puntos[i]} puntos`;
      li.className = vista ? (i === p.pistas - 1 && !todas ? 'nueva' : '') : todas ? 'sobrante' : 'tapada';
      if (!vista && !todas) li.setAttribute('aria-hidden', 'true');
      return li;
    }));
    $('quien-valor').textContent = `Ahora vale ${valorActual(p)} puntos`;
    const quedan = p.pistas < QUIEN.puntos.length;
    $('btn-pista').disabled = !quedan;
    $('btn-pista').textContent = quedan ? `🔎 Otra pista (−${valorActual(p) - QUIEN.puntos[p.pistas]})` : 'No quedan pistas';
  }

  function pintarPersonaje() {
    const x = personajeActual(p);
    pintarMarcador();
    pintarPistas();
    $('quien-resultado').textContent = '';
    $('quien-resultado').className = 'trola-resultado';
    $('btn-pista').hidden = false;
    $('btn-siguiente-quien').hidden = true;
    cuadro.value = '';
    pintarSugerencias([]);
    $('quien-pega').textContent = '';
    $('quien-form').hidden = false;
    presentador.expresion('neutral');
    sonido?.tension(x.nivel - 1);
    hablar?.decir(x.pistas[0]);
  }

  function otraPista() {
    if (!pedirPista(p)) return;
    sonido?.efecto('clic');
    pintarPistas();
    const texto = personajeActual(p).pistas[p.pistas - 1];
    $('quien-aviso').textContent = `Pista ${p.pistas}: ${texto}`;
    hablar?.decir(texto);
  }

  function contestar(nombre) {
    const x = personajeActual(p);
    const r = responderQuien(p, nombre);
    if (!r) return;
    hablar?.callar();
    pintarSugerencias([]);
    $('quien-form').hidden = true;
    sonido?.efecto(r.acierto ? 'acierto' : 'fallo');
    lanzarOnomatopeya(r.acierto ? `+${r.puntos}` : nombre ? '¡NO SOY!' : '¡OTRA VEZ SERÁ!', !r.acierto);
    presentador.expresion(r.acierto ? (p.pistas === 1 ? 'nomelocreo' : 'contento') : 'burlon');
    presentador.decir(r.acierto ? (p.pistas === 1 ? 'quienPrimera' : 'quienAcierto') : 'quienFallo', vars);
    const res = $('quien-resultado');
    res.className = `trola-resultado ${r.acierto ? 'bien' : 'mal'}`;
    const conPistas = p.pistas === 1 ? 'con una sola pista' : `con ${p.pistas} pistas`;
    res.textContent = r.acierto ? `✅ ¡Era ${x.nombre}! ${conPuntos(r.puntos)} ${conPistas}.` : nombre ? `❌ Has dicho ${nombre}. Era ${x.nombre}.` : `❌ Era ${x.nombre}.`;
    pintarMarcador();
    pintarPistas();
    $('quien-valor').textContent = `Soy ${x.nombre}`;
    $('btn-pista').hidden = true;
    const sig = $('btn-siguiente-quien');
    sig.textContent = p.indice === p.preguntas.length - 1 ? 'Ver resultado' : 'Siguiente';
    sig.hidden = false;
    sig.focus({ preventScroll: true });
  }

  function siguiente() {
    if (!siguientePersonaje(p)) return;
    sonido?.efecto('clic');
    if (p.estado !== 'jugando') { cerrar(); alTerminar(p); return; }
    pintarPersonaje();
    enfocar();
    $('quien-panel').scrollIntoView({ block: 'nearest' });
  }

  function enfocar() {
    (conRaton ? cuadro : $('quien-panel')).focus({ preventScroll: true });
  }

  function marcar(i) {
    marcada = i;
    [...lista.children].forEach((li, j) => li.setAttribute('aria-selected', String(j === i)));
    if (i >= 0) cuadro.setAttribute('aria-activedescendant', lista.children[i].id);
    else cuadro.removeAttribute('aria-activedescendant');
  }

  function pintarSugerencias(cuales) {
    sugeridos = cuales;
    lista.replaceChildren(...cuales.map((nombre, i) => {
      const li = document.createElement('li');
      li.id = `quien-sugerencia-${i}`;
      li.setAttribute('role', 'option');
      li.textContent = nombre;
      li.onclick = () => contestar(nombre);
      return li;
    }));
    lista.hidden = !cuales.length;
    if (cuales.length && conRaton) lista.scrollIntoView({ block: 'nearest' });
    cuadro.setAttribute('aria-expanded', String(cuales.length > 0));
    marcar(-1);
  }

  /** Si lo escrito no deja claro un nombre, avisa y no gasta el intento. */
  function responder() {
    if (marcada >= 0) { contestar(sugeridos[marcada]); return; }
    const posibles = buscador.resolver(cuadro.value);
    if (posibles.length === 1) { contestar(posibles[0]); return; }
    pintarSugerencias(buscador.sugerir(cuadro.value));
    $('quien-pega').textContent = !cuadro.value.trim() ? 'Escribe un nombre.'
      : posibles.length ? 'Hay varios que se llaman así: elige uno de la lista o escribe algo más.'
        : sugeridos.length ? '¿Es alguno de estos? Elige uno o sigue escribiendo.'
          : 'Ese nombre no está en el juego. Prueba con otro: no pierdes el intento.';
    cuadro.focus({ preventScroll: true });
  }

  function teclaCuadro(ev) {
    if (ev.key === 'Escape') pintarSugerencias([]);
    if (!sugeridos.length || !['ArrowDown', 'ArrowUp'].includes(ev.key)) return;
    ev.preventDefault();
    const n = sugeridos.length;
    marcar(ev.key === 'ArrowDown' ? (marcada + 1) % n : (marcada <= 0 ? n : marcada) - 1);
  }

  function cerrar() {
    $('quien-aviso').textContent = '';
    sonido?.musica(false);
    hablar?.callar();
  }

  function verPartida(si) {
    for (const id of ['quien-pistas', 'quien-form', 'btn-pista', 'quien-resultado']) $(id).hidden = !si;
    $('quien-reglas').hidden = si;
    $('btn-empezar-quien').hidden = si;
    if (!si) $('btn-siguiente-quien').hidden = true;
  }

  cuadro.oninput = () => { $('quien-pega').textContent = ''; pintarSugerencias(buscador.sugerir(cuadro.value)); };
  cuadro.onkeydown = teclaCuadro;
  cuadro.onfocus = () => { if (!conRaton) setTimeout(() => cuadro.scrollIntoView({ block: 'start' }), 300); };
  $('quien-form').onsubmit = (ev) => { ev.preventDefault(); responder(); };
  $('btn-rendirse').onclick = () => contestar(null);
  $('btn-pista').onclick = () => { otraPista(); if (conRaton) cuadro.focus({ preventScroll: true }); };
  $('btn-siguiente-quien').onclick = siguiente;
  $('btn-salir-quien').onclick = () => { cerrar(); sonido?.efecto('clic'); alSalir(p); };
  $('btn-empezar-quien').onclick = () => {
    sonido?.efecto('clic');
    sonido?.musica(true);
    verPartida(true);
    pintarPersonaje();
    enfocar();
  };

  // Antes de empezar: las reglas.
  pintarMarcador();
  verPartida(false);
  $('quien-valor').textContent = 'Cómo se juega';
  $('quien-reglas').textContent = `${p.preguntas.length} personajes y ${QUIEN.puntos.length} pistas de cada uno, de difícil a fácil. Con una pista ganas ${QUIEN.puntos[0]} puntos; cada pista de más vale menos. Escribe el nombre y, si quieres, elígelo en la lista que sale debajo. Solo tienes un intento: si fallas, no sumas nada.`;
  presentador.expresion('burlon');
  hablar?.decir(presentador.decir('inicioQuien', vars));
}
