// Pantalla de pregunta: escalera, comodines, respuestas, suspense y revelación.
import { TIEMPOS, PREMIOS, SEGUROS, NOMBRES_TEMA } from '../config.js';
import { preguntaActual, elegirRespuesta, revelar, plantarse, premioEnJuego } from '../partida.js';
import { cincuenta, publico, llamada } from '../comodines.js';
import { momentoPregunta, crearFrasero } from '../frases.js';
import { amigosActivos } from '../personajes.js';
import { euros, letra } from '../formato.js';
import { abrirLlamada, mostrarRespuestaLlamada, abrirPublico } from './vinetas.js';

const $ = (id) => document.getElementById(id);

const ONOMATOPEYAS_BUENAS = ['¡ZAS!', '¡OLÉ!', '¡ARSA!', '¡TOMA!'];
const ONOMATOPEYAS_MALAS = ['¡BOING!', '¡CATAPLÁN!', '¡CRASH!', '¡OJÚ!'];

export function lanzarOnomatopeya(texto, mala = false) {
  const o = $('onomatopeya');
  o.textContent = texto;
  o.classList.remove('mostrar', 'mala');
  void o.offsetWidth;
  o.classList.add('mostrar');
  if (mala) o.classList.add('mala');
}

function temblar() {
  const app = $('app');
  app.classList.remove('temblor');
  void app.offsetWidth;
  app.classList.add('temblor');
}

/**
 * Juega la partida `p`. deps: { presentador, sonido, personajes, rng, apodo, alTerminar(p) }
 */
export function iniciarJuego(p, deps) {
  const { presentador, sonido, personajes, rng, apodo, alTerminar } = deps;
  const vars = () => ({ apodo, premio: euros(premioEnJuego(p)) });
  const nivel = () => p.indice + 1;
  let bloqueado = false;
  let primera = true;

  function pintarEscalera() {
    const items = PREMIOS.map((premio, i) => {
      const n = i + 1;
      const clases = [SEGUROS.includes(n) ? 'seguro' : '', i < p.indice ? 'superada' : '', i === p.indice ? 'actual' : ''].join(' ');
      return `<li class="${clases}"${i === p.indice ? ' aria-current="step"' : ''}><span>${n}</span><span>${euros(premio)}</span></li>`;
    }).join('');
    $('escalera').innerHTML = `<ol>${items}</ol>`;
  }

  function pintarComodines() {
    for (const [clave, id] of [['cincuenta', 'c-cincuenta'], ['llamada', 'c-llamada'], ['publico', 'c-publico']]) {
      const b = $(id);
      b.classList.toggle('usado', p.comodines[clave]);
      b.disabled = p.comodines[clave] || p.estado !== 'jugando';
    }
  }

  function pintarRespuestas() {
    const q = preguntaActual(p);
    const cont = $('respuestas');
    cont.innerHTML = '';
    q.respuestas.forEach((texto, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'respuesta';
      b.dataset.i = i;
      b.innerHTML = `<span class="letra">${letra(i)}</span><span class="texto"></span>`;
      b.querySelector('.texto').textContent = texto;
      b.setAttribute('aria-label', `${letra(i)}: ${texto}`);
      if (p.eliminadas.includes(i)) { b.classList.add('eliminada'); b.disabled = true; }
      b.onclick = () => responder(i);
      cont.appendChild(b);
    });
  }

  function pintarPlantarse() {
    const btn = $('btn-plantarse');
    btn.hidden = p.indice === 0 || p.estado !== 'jugando';
    if (!btn.hidden) btn.textContent = `✋ Me planto con ${euros(PREMIOS[p.indice - 1])}`;
  }

  function mostrarPregunta() {
    bloqueado = false;
    const q = preguntaActual(p);
    $('chip-pregunta').textContent = `Pregunta ${nivel()} · ${euros(premioEnJuego(p))}`;
    $('pregunta').innerHTML = '<span class="tema-pregunta"></span><span class="texto"></span>';
    $('pregunta').querySelector('.tema-pregunta').textContent = NOMBRES_TEMA[q.tema] ?? q.tema;
    $('pregunta').querySelector('.texto').textContent = q.pregunta;
    $('tras-respuesta').hidden = true;
    pintarEscalera();
    pintarComodines();
    pintarRespuestas();
    pintarPlantarse();
    presentador.expresion('neutral');
    presentador.decir(primera ? 'inicioPartida' : nivel() === 15 ? 'ultima' : momentoPregunta(nivel()), vars());
    primera = false;
    presentador.iniciarTardanza(vars());
  }

  function responder(i) {
    if (bloqueado || !elegirRespuesta(p, i)) return;
    bloqueado = true;
    presentador.pararTardanza();
    sonido?.efecto('clic');
    sonido?.efecto('suspense');
    $('btn-plantarse').hidden = true;
    pintarComodines();
    const botones = [...$('respuestas').children];
    botones.forEach((b) => { b.disabled = true; });
    botones[i].classList.add('elegida');
    presentador.expresion('burlon');
    presentador.decirTexto('¿Respuesta definitiva? Uy, uy, uy…');

    setTimeout(() => {
      const { correcta } = revelar(p);
      const q = p.preguntas[p.estado === 'jugando' ? p.indice - 1 : p.indice];
      botones[q.correcta].classList.remove('elegida');
      botones[q.correcta].classList.add('correcta');
      if (correcta) {
        sonido?.efecto('acierto');
        lanzarOnomatopeya(ONOMATOPEYAS_BUENAS[Math.floor(rng() * ONOMATOPEYAS_BUENAS.length)]);
        presentador.expresion(p.estado === 'ganado' ? 'nomelocreo' : 'contento');
        presentador.decir(p.estado === 'ganado' ? 'victoria' : 'acierto', vars());
      } else {
        botones[i].classList.remove('elegida');
        botones[i].classList.add('incorrecta');
        sonido?.efecto('fallo');
        lanzarOnomatopeya(ONOMATOPEYAS_MALAS[Math.floor(rng() * ONOMATOPEYAS_MALAS.length)], true);
        temblar();
        presentador.expresion(p.indice >= 13 ? 'nomelocreo' : 'sorprendido');
        presentador.decir('fallo', vars());
      }
      const cur = $('curiosidad');
      cur.hidden = !q.curiosidad;
      cur.textContent = q.curiosidad ?? '';
      $('btn-siguiente').textContent = p.estado === 'jugando' ? 'Siguiente pregunta ➜' : 'Ver resultado ➜';
      $('tras-respuesta').hidden = false;
      $('btn-siguiente').focus({ preventScroll: true });
      $('tras-respuesta').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, TIEMPOS.suspense);
  }

  $('btn-siguiente').onclick = () => {
    sonido?.efecto('clic');
    if (p.estado === 'jugando') mostrarPregunta();
    else terminar();
  };

  $('btn-plantarse').onclick = () => {
    if (bloqueado || !plantarse(p)) return;
    presentador.pararTardanza();
    sonido?.efecto('clic');
    terminar();
  };

  function terminar() {
    presentador.pararTardanza();
    sonido?.musica(false);
    alTerminar(p);
  }

  // ----- Comodines -----
  function usarComodin(clave) {
    if (bloqueado || p.estado !== 'jugando' || p.comodines[clave]) return false;
    sonido?.efecto('comodin');
    presentador.pararTardanza();
    presentador.expresion('burlon');
    return true;
  }
  const reanudar = () => { if (p.estado === 'jugando' && !bloqueado) presentador.iniciarTardanza(vars()); pintarComodines(); };

  $('c-cincuenta').onclick = () => {
    if (!usarComodin('cincuenta')) return;
    p.comodines.cincuenta = true;
    p.eliminadas = cincuenta(preguntaActual(p), rng);
    pintarRespuestas();
    presentador.decir('cincuenta', vars());
    reanudar();
  };

  $('c-publico').onclick = () => {
    if (!usarComodin('publico')) return;
    p.comodines.publico = true;
    presentador.decir('publico', vars());
    abrirPublico(publico(preguntaActual(p), nivel(), rng, p.eliminadas), reanudar);
  };

  $('c-llamada').onclick = () => {
    if (!usarComodin('llamada')) return;
    presentador.decir('llamada', vars());
    abrirLlamada(amigosActivos(personajes), (amigo) => {
      p.comodines.llamada = true;
      pintarComodines();
      const r = llamada(preguntaActual(p), nivel(), amigo, rng, p.eliminadas);
      const frase = crearFrasero(amigo.frases ?? {}, rng).decir(r.tono) || (r.indice === null ? 'Ni idea, illo.' : 'Yo diría la {letra}.');
      mostrarRespuestaLlamada(amigo, r, frase);
    }, reanudar);
  };

  // Escalera desplegable en móvil
  $('btn-escalera').onclick = () => {
    const abierta = $('escalera').classList.toggle('abierta');
    $('btn-escalera').setAttribute('aria-expanded', String(abierta));
  };

  sonido?.musica(true);
  mostrarPregunta();
}
