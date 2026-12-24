// Pantalla del modo «¿Quién soy?»: pistas que se van destapando y 4 personajes para elegir.
import { personajeActual, valorActual, pedirPista, responderQuien, siguientePersonaje } from '../quien.js';
import { QUIEN } from '../config.js';
import { letra, puntos as conPuntos } from '../formato.js';
import { lanzarOnomatopeya } from './juego.js';

const $ = (id) => document.getElementById(id);

/** deps: { presentador, hablar, sonido, apodo, alTerminar(p), alSalir(p) } */
export function iniciarQuien(p, deps) {
  const { presentador, hablar, sonido, apodo, alTerminar, alSalir } = deps;
  const vars = { apodo };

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
    $('quien-opciones').replaceChildren(...x.opciones.map((nombre, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'respuesta';
      b.innerHTML = '<span class="letra"></span><span class="texto"></span>';
      b.querySelector('.letra').textContent = letra(i);
      b.querySelector('.texto').textContent = nombre;
      b.onclick = () => contestar(i);
      return b;
    }));
    $('quien-resultado').textContent = '';
    $('quien-resultado').className = 'trola-resultado';
    $('btn-pista').hidden = false;
    $('btn-siguiente-quien').hidden = true;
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

  function contestar(i) {
    const x = personajeActual(p);
    const r = responderQuien(p, i);
    if (!r) return;
    hablar?.callar();
    [...$('quien-opciones').children].forEach((b, j) => {
      b.disabled = true;
      if (j === x.correcta) b.classList.add('correcta');
      else if (j === i) b.classList.add('incorrecta');
    });
    sonido?.efecto(r.acierto ? 'acierto' : 'fallo');
    lanzarOnomatopeya(r.acierto ? `+${r.puntos}` : '¡NO SOY!', !r.acierto);
    presentador.expresion(r.acierto ? (p.pistas === 1 ? 'nomelocreo' : 'contento') : 'burlon');
    presentador.decir(r.acierto ? (p.pistas === 1 ? 'quienPrimera' : 'quienAcierto') : 'quienFallo', vars);
    const res = $('quien-resultado');
    res.className = `trola-resultado ${r.acierto ? 'bien' : 'mal'}`;
    const conPistas = p.pistas === 1 ? 'con una sola pista' : `con ${p.pistas} pistas`;
    res.textContent = r.acierto ? `✅ ¡Era ${x.nombre}! ${conPuntos(r.puntos)} ${conPistas}.` : `❌ Era ${x.nombre}.`;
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
    $('quien-panel').focus({ preventScroll: true });
    $('quien-panel').scrollIntoView({ block: 'nearest' });
  }

  function tecla(ev) {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (k === 'p') otraPista();
    else if (/^[1-4]$/.test(k)) contestar(Number(k) - 1);
  }

  function cerrar() {
    document.removeEventListener('keydown', tecla);
    $('quien-aviso').textContent = '';
    sonido?.musica(false);
    hablar?.callar();
  }

  function verPartida(si) {
    for (const id of ['quien-pistas', 'quien-opciones', 'btn-pista', 'quien-resultado']) $(id).hidden = !si;
    $('quien-reglas').hidden = si;
    $('btn-empezar-quien').hidden = si;
    if (!si) $('btn-siguiente-quien').hidden = true;
  }

  $('btn-pista').onclick = otraPista;
  $('btn-siguiente-quien').onclick = siguiente;
  $('btn-salir-quien').onclick = () => { cerrar(); sonido?.efecto('clic'); alSalir(p); };
  $('btn-empezar-quien').onclick = () => {
    sonido?.efecto('clic');
    sonido?.musica(true);
    verPartida(true);
    document.addEventListener('keydown', tecla);
    pintarPersonaje();
    $('quien-panel').focus({ preventScroll: true });
  };

  // Antes de empezar: las reglas.
  pintarMarcador();
  verPartida(false);
  $('quien-valor').textContent = 'Cómo se juega';
  $('quien-reglas').textContent = `${p.preguntas.length} personajes y ${QUIEN.puntos.length} pistas de cada uno, de difícil a fácil. Con una pista ganas ${QUIEN.puntos[0]} puntos; cada pista de más vale menos. Si fallas, no sumas nada.`;
  presentador.expresion('burlon');
  hablar?.decir(presentador.decir('inicioQuien', vars));
}
