// Pantalla de pregunta: escalera, comodines, respuestas, suspense y revelación.
import { TIEMPOS, PREMIOS, SEGUROS, NOMBRES_TEMA, SUPERVIVENCIA } from '../config.js';
import { preguntaActual, elegirRespuesta, revelar, plantarse, premioEnJuego, cambiarPregunta, nivelActual, aciertos } from '../partida.js';
import { cincuenta, publico, llamada, preguntaDeCambio, comentarioLlamada } from '../comodines.js';
import { momentoPregunta, crearFrasero } from '../frases.js';
import { amigosActivos } from '../personajes.js';
import { euros, letra } from '../formato.js';
import { abrirLlamada, mostrarRespuestaLlamada, abrirPublico } from './vinetas.js';
import { pintarAvatar } from './avatares.js';

const $ = (id) => document.getElementById(id);

const ONOMATOPEYAS_BUENAS = ['¡ZAS!', '¡OLÉ!', '¡BOOM!', '¡TOMA!'];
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
 * Juega la partida `p`. deps: { presentador, sonido, personajes, banco, rng, apodo, alTerminar(p) }
 */
export function iniciarJuego(p, deps) {
  const { presentador, sonido, personajes, banco, rng, apodo, alTerminar } = deps;
  const clasico = p.modo === 'clasico';
  const vars = () => ({ apodo, premio: clasico ? euros(premioEnJuego(p)) : '' });
  const nivel = () => nivelActual(p);
  let bloqueado = false;
  let primera = true;
  let consejo = null; // { amigo, respuesta, indice } de la llamada en la pregunta actual

  function pintarMarcador() {
    const n = p.indice + 1;
    $('chip-pregunta').textContent = clasico ? `Pregunta ${n} · ${euros(premioEnJuego(p))}`
      : p.modo === 'temas' ? `Pregunta ${n} de ${p.preguntas.length}` : `Pregunta ${n}`;
    const vidas = $('chip-vidas');
    vidas.hidden = p.vidas === null;
    if (p.vidas !== null) {
      vidas.textContent = '❤️'.repeat(p.vidas) + '🖤'.repeat(SUPERVIVENCIA.vidas - p.vidas);
      vidas.setAttribute('aria-label', p.vidas === 1 ? 'Te queda 1 vida' : `Te quedan ${p.vidas} vidas`);
    }
    $('chip-aciertos').hidden = clasico;
    $('chip-aciertos').textContent = `✅ ${aciertos(p)}`;
    $('chip-aciertos').setAttribute('aria-label', `Aciertos: ${aciertos(p)}`);
  }

  function pintarEscalera() {
    $('juego').classList.toggle('sin-premios', !clasico);
    if (!clasico) return;
    const items = PREMIOS.map((premio, i) => {
      const n = i + 1;
      const clases = [SEGUROS.includes(n) ? 'seguro' : '', i < p.indice ? 'superada' : '', i === p.indice ? 'actual' : ''].join(' ');
      return `<li class="${clases}"${i === p.indice ? ' aria-current="step"' : ''}><span>${n}</span><span>${euros(premio)}</span></li>`;
    }).join('');
    $('escalera').innerHTML = `<ol>${items}</ol>`;
  }

  function pintarComodines() {
    for (const [clave, id] of [['cincuenta', 'c-cincuenta'], ['llamada', 'c-llamada'], ['publico', 'c-publico'], ['cambio', 'c-cambio']]) {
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
    if (p.modo === 'temas') btn.hidden = true;
    if (!btn.hidden) btn.textContent = clasico ? `✋ Me planto con ${euros(PREMIOS[p.indice - 1])}` : '✋ Lo dejo aquí';
  }

  /** Frase de Omar al salir una pregunta. */
  function momentoAlPreguntar() {
    if (primera) return { clasico: 'inicioPartida', supervivencia: 'inicioSupervivencia', temas: 'inicioTemas' }[p.modo];
    if (clasico && nivel() === 15) return 'ultima';
    return momentoPregunta(nivel());
  }

  function mostrarPregunta() {
    bloqueado = false;
    const q = preguntaActual(p);
    pintarMarcador();
    $('pregunta').innerHTML = '<span class="tema-pregunta"></span><span class="texto"></span>';
    $('pregunta').querySelector('.tema-pregunta').textContent = NOMBRES_TEMA[q.tema] ?? q.tema;
    $('pregunta').querySelector('.texto').textContent = q.pregunta;
    $('tras-respuesta').hidden = true;
    sonido?.tension(nivel() <= 5 ? 0 : nivel() <= 10 ? 1 : 2);
    pintarEscalera();
    pintarComodines();
    pintarRespuestas();
    pintarPlantarse();
    presentador.expresion('neutral');
    presentador.decir(momentoAlPreguntar(), vars());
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
    presentador.decirTexto(p.modo === 'supervivencia'
      ? '¿Respuesta definitiva? Mira que te juegas una vida.'
      : '¿Respuesta definitiva? Piénsalo bien, que aquí no hay segunda vuelta.');

    const respondida = p.indice;
    const q = preguntaActual(p);
    setTimeout(() => {
      const { correcta } = revelar(p);
      botones[q.correcta].classList.remove('elegida');
      botones[q.correcta].classList.add('correcta');
      if (correcta) {
        sonido?.efecto(p.estado === 'ganado' ? 'victoria' : 'acierto');
        lanzarOnomatopeya(ONOMATOPEYAS_BUENAS[Math.floor(rng() * ONOMATOPEYAS_BUENAS.length)]);
        presentador.expresion(p.estado === 'ganado' ? 'nomelocreo' : 'contento');
        presentador.decir(clasico && p.estado === 'ganado' ? 'victoria' : 'acierto', vars());
      } else {
        botones[i].classList.remove('elegida');
        botones[i].classList.add('incorrecta');
        sonido?.efecto('fallo');
        lanzarOnomatopeya(ONOMATOPEYAS_MALAS[Math.floor(rng() * ONOMATOPEYAS_MALAS.length)], true);
        temblar();
        presentador.expresion(clasico && p.indice >= 13 ? 'nomelocreo' : 'sorprendido');
        presentador.decir(p.vidas === 1 ? 'ultimaVida' : p.vidas > 1 ? 'pierdeVida' : 'fallo', vars());
      }
      pintarComentarioAmigo(q.correcta, respondida);
      if (!clasico) { const n = $('chip-pregunta').textContent; pintarMarcador(); $('chip-pregunta').textContent = n; }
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
    sonido?.efecto('plantarse');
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
    sonido?.efecto('publico');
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
      consejo = { amigo, respuesta: r, indice: p.indice };
      sonido?.efecto('ring');
      mostrarRespuestaLlamada(amigo, r, frase);
    }, reanudar);
  };

  $('c-cambio').onclick = () => {
    if (bloqueado || p.estado !== 'jugando' || p.comodines.cambio) return;
    // En supervivencia la lista incluye todo el banco: solo cuentan como usadas las que ya han salido.
    const usadas = p.modo === 'supervivencia' ? p.preguntas.slice(0, p.indice + 1) : p.preguntas;
    const posibles = p.modo === 'temas' ? banco.filter((q) => q.tema === preguntaActual(p).tema) : banco;
    const nueva = preguntaDeCambio(posibles, preguntaActual(p), new Set(usadas.map((q) => q.id)), rng);
    if (!usarComodin('cambio') || !cambiarPregunta(p, nueva, rng)) return;
    sonido?.efecto('cambio');
    consejo = null;
    mostrarPregunta();
    presentador.expresion('burlon');
    presentador.decir('cambio', vars());
  };

  function pintarComentarioAmigo(correcta, respondida) {
    const caja = $('comentario-amigo');
    const c = consejo && consejo.indice === respondida ? comentarioLlamada(consejo.amigo, consejo.respuesta, correcta, rng) : null;
    caja.hidden = !c;
    if (!c) return;
    caja.querySelector('.nombre-personaje').textContent = consejo.amigo.nombre;
    caja.querySelector('.texto').textContent = c.texto;
    pintarAvatar(caja.querySelector('.avatar'), consejo.amigo, c.expresion);
  }

  // Escalera desplegable en móvil
  $('btn-escalera').onclick = () => {
    const abierta = $('escalera').classList.toggle('abierta');
    $('btn-escalera').setAttribute('aria-expanded', String(abierta));
  };

  sonido?.musica(true);
  mostrarPregunta();
}
