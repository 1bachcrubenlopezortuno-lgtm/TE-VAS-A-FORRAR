// Pantalla del modo «¿Verdad o trola?»: afirmación, reloj, dos botones y pasa sola a la siguiente.
import { afirmacionActual, responderTrola, multiplicador, tiempoPara, momentoTrola } from '../trola.js';
import { NOMBRES_TEMA, TROLA } from '../config.js';
import { puntos as conPuntos } from '../formato.js';
import { lanzarOnomatopeya } from './juego.js';

const $ = (id) => document.getElementById(id);

/** deps: { presentador, hablar, sonido, apodo, alTerminar(p), alSalir(p) } */
export function iniciarTrola(p, deps) {
  const { presentador, hablar, sonido, apodo, alTerminar, alSalir } = deps;
  const vars = { apodo };
  const botones = [$('btn-verdad'), $('btn-trola')];
  let esperando = false; // true mientras se puede contestar
  let temporizador = null;

  function pintarPuntos() {
    const texto = conPuntos(p.puntos);
    $('trola-puntos').textContent = `⭐ ${texto.split(' ')[0]}`; // solo el número: en el móvil no cabe más
    $('trola-puntos').setAttribute('aria-label', texto);
  }

  function pintarMarcador() {
    $('trola-numero').textContent = `${p.indice + 1} de ${p.preguntas.length}`;
    pintarPuntos();
    const x = multiplicador(p);
    $('trola-racha').textContent = `🔥 x${x}`;
    $('trola-racha').setAttribute('aria-label', `El próximo acierto vale por ${x}`);
    $('trola-racha').classList.toggle('encendida', x > 1);
  }

  function pintarReloj(ms) {
    const barra = $('trola-reloj').firstElementChild;
    barra.style.animation = 'none';
    void barra.offsetWidth; // reinicia la animación
    barra.style.setProperty('--reloj', `${ms}ms`);
    barra.style.animation = ms ? `vaciar ${ms}ms linear forwards` : 'none';
  }

  function pintarAfirmacion(tema, texto) {
    $('afirmacion').querySelector('.tema-pregunta').textContent = tema;
    $('afirmacion').querySelector('.texto').textContent = texto;
  }

  function siguiente() {
    const a = afirmacionActual(p);
    pintarMarcador();
    pintarAfirmacion(NOMBRES_TEMA[a.tema] ?? a.tema, a.texto);
    $('trola-resultado').textContent = '';
    $('trola-resultado').className = 'trola-resultado';
    for (const b of botones) { b.disabled = false; b.classList.remove('elegido'); }
    presentador.expresion('neutral');
    sonido?.tension(a.nivel <= 5 ? 0 : a.nivel <= 10 ? 1 : 2);
    hablar?.decir(a.texto);
    const ms = tiempoPara(a.texto);
    pintarReloj(ms);
    esperando = true;
    temporizador = setTimeout(() => contestar(null), ms);
  }

  function contestar(dice) {
    if (!esperando) return;
    esperando = false;
    clearTimeout(temporizador);
    const barra = $('trola-reloj').firstElementChild;
    barra.style.animationPlayState = 'paused';
    const a = afirmacionActual(p);
    const { acierto, puntos } = responderTrola(p, dice);
    for (const b of botones) b.disabled = true;
    if (dice !== null) botones[dice ? 0 : 1].classList.add('elegido');

    sonido?.efecto(acierto ? 'acierto' : 'fallo');
    if (acierto) lanzarOnomatopeya(`+${puntos}`);
    else lanzarOnomatopeya(dice === null ? '¡TIEMPO!' : a.verdad ? '¡ERA VERDAD!' : '¡TROLA!', true);
    presentador.expresion(acierto ? 'contento' : dice === null ? 'burlon' : 'sorprendido');
    presentador.decir(momentoTrola({ acierto, tiempo: dice !== null, verdad: a.verdad, racha: p.racha }), vars);

    const r = $('trola-resultado');
    r.className = `trola-resultado ${acierto ? 'bien' : 'mal'}`;
    r.textContent = `${acierto ? '✅' : '❌'} ${a.verdad ? 'Era verdad.' : `Era trola. ${a.correccion}`}`;
    pintarPuntos();

    const { acierto: pausaAcierto, conCorreccion, fallo } = TROLA.pausas;
    temporizador = setTimeout(() => {
      if (p.estado === 'jugando') siguiente();
      else { cerrar(); alTerminar(p); }
    }, !acierto ? fallo : a.verdad ? pausaAcierto : conCorreccion);
  }

  function tecla(ev) {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const k = ev.key.toLowerCase();
    if (k === 'v') contestar(true);
    else if (k === 't') contestar(false);
  }

  function cerrar() {
    esperando = false;
    clearTimeout(temporizador);
    document.removeEventListener('keydown', tecla);
    pintarReloj(0);
    sonido?.musica(false);
    hablar?.callar();
  }

  botones[0].onclick = () => contestar(true);
  botones[1].onclick = () => contestar(false);
  $('btn-salir-trola').onclick = () => { cerrar(); sonido?.efecto('clic'); alSalir(p); };
  $('btn-empezar-trola').onclick = () => {
    sonido?.efecto('clic');
    sonido?.musica(true);
    $('btn-empezar-trola').hidden = true;
    $('trola-botones').hidden = false;
    document.addEventListener('keydown', tecla);
    $('afirmacion').focus({ preventScroll: true });
    siguiente();
  };

  // Antes de empezar: las reglas, sin reloj.
  pintarMarcador();
  pintarReloj(0);
  pintarAfirmacion('Cómo se juega', `${p.preguntas.length} afirmaciones. Di si cada una es verdad o trola antes de que se acabe el tiempo. Cada acierto seguido vale más puntos.`);
  $('trola-resultado').textContent = '';
  $('trola-resultado').className = 'trola-resultado';
  $('trola-botones').hidden = true;
  $('btn-empezar-trola').hidden = false;
  presentador.expresion('burlon');
  hablar?.decir(presentador.decir('inicioTrola', vars));
}
