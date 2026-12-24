// Pantalla del modo «¿Qué fue antes?»: dos hechos para elegir y la línea del tiempo que se va llenando.
import { elegirAntes, siguienteRonda, anoTexto, anosEntre } from '../antes.js';
import { ANTES } from '../config.js';
import { lanzarOnomatopeya } from './juego.js';

const $ = (id) => document.getElementById(id);

/** deps: { presentador, hablar, sonido, apodo, alTerminar(p), alSalir(p) } */
export function iniciarAntes(p, deps) {
  const { presentador, hablar, sonido, apodo, alTerminar, alSalir } = deps;
  const vars = { apodo };

  function pintarMarcador() {
    $('antes-ronda').textContent = `Ronda ${p.ronda}`;
    $('antes-vidas').textContent = '❤️'.repeat(p.vidas) + '🖤'.repeat(ANTES.vidas - p.vidas);
    $('antes-vidas').setAttribute('aria-label', p.vidas === 1 ? 'Te queda 1 vida' : `Te quedan ${p.vidas} vidas`);
    $('antes-aciertos').textContent = `✅ ${p.acertadas}`;
    $('antes-aciertos').setAttribute('aria-label', p.acertadas === 1 ? '1 acierto' : `${p.acertadas} aciertos`);
  }

  function pintarLinea(nuevos = []) {
    $('antes-linea-caja').hidden = p.linea.length === 0;
    $('antes-linea').replaceChildren(...p.linea.map((h) => {
      const li = document.createElement('li');
      li.innerHTML = '<strong></strong><span></span>';
      li.querySelector('strong').textContent = anoTexto(h);
      li.querySelector('span').textContent = h.t;
      if (nuevos.includes(h)) li.className = 'nuevo';
      return li;
    }));
    // Solo se desplaza la tira, no la página.
    const caja = $('antes-linea');
    const primero = caja.querySelector('.nuevo');
    if (primero) caja.scrollLeft = primero.offsetLeft - caja.offsetLeft - 12;
  }

  function pintarPareja() {
    pintarMarcador();
    $('antes-opciones').replaceChildren(...p.pareja.map((h, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'respuesta hecho';
      b.innerHTML = '<span class="texto"></span><strong class="ano"></strong>';
      b.querySelector('.texto').textContent = h.t;
      b.querySelector('.ano').textContent = '¿?';
      b.onclick = () => elegir(i);
      return b;
    }));
    $('antes-resultado').textContent = '';
    $('antes-resultado').className = 'trola-resultado';
    $('btn-siguiente-antes').hidden = true;
    presentador.expresion('neutral');
    sonido?.tension(p.ronda <= 4 ? 0 : p.ronda <= 15 ? 1 : 2);
    hablar?.decir(`¿Qué pasó antes? ¿${p.pareja[0].t}, o ${p.pareja[1].t}?`);
  }

  function elegir(i) {
    const r = elegirAntes(p, i);
    if (!r) return;
    hablar?.callar();
    [...$('antes-opciones').children].forEach((b, j) => {
      b.disabled = true;
      b.querySelector('.ano').textContent = anoTexto(p.pareja[j]);
      if (j === r.primero) b.classList.add('correcta');
      else if (j === i) b.classList.add('incorrecta');
    });
    sonido?.efecto(r.acierto ? 'acierto' : 'fallo');
    lanzarOnomatopeya(r.acierto ? '¡ZAS!' : '¡AL REVÉS!', !r.acierto);
    presentador.expresion(r.acierto ? 'contento' : 'sorprendido');
    presentador.decir(r.acierto ? 'antesAcierto' : p.vidas === 1 ? 'ultimaVida' : 'antesFallo', vars);
    const res = $('antes-resultado');
    res.className = `trola-resultado ${r.acierto ? 'bien' : 'mal'}`;
    const anos = anosEntre(p.pareja[0], p.pareja[1]);
    const aprox = p.pareja.some((h) => h.aprox) ? 'Unos ' : '';
    res.textContent = `${r.acierto ? '✅ ¡Bien!' : '❌ No.'} Primero: ${p.pareja[r.primero].t}. ${aprox}${anos} años de diferencia.`;
    pintarMarcador();
    if (r.acierto) pintarLinea(p.pareja);
    const sig = $('btn-siguiente-antes');
    sig.textContent = p.vidas === 0 || p.ronda === ANTES.maxRondas ? 'Ver resultado' : 'Siguiente';
    sig.hidden = false;
    sig.focus({ preventScroll: true });
  }

  function siguiente() {
    if (!siguienteRonda(p)) return;
    sonido?.efecto('clic');
    if (p.estado !== 'jugando') { cerrar(); alTerminar(p); return; }
    pintarPareja();
    $('antes-panel').focus({ preventScroll: true });
    $('antes-panel').scrollIntoView({ block: 'nearest' });
  }

  function tecla(ev) {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.key === '1' || ev.key === '2') elegir(Number(ev.key) - 1);
  }

  function cerrar() {
    document.removeEventListener('keydown', tecla);
    sonido?.musica(false);
    hablar?.callar();
  }

  function verPartida(si) {
    for (const id of ['antes-opciones', 'antes-resultado']) $(id).hidden = !si;
    $('btn-empezar-antes').hidden = si;
    if (!si) $('btn-siguiente-antes').hidden = true;
  }

  $('btn-siguiente-antes').onclick = siguiente;
  $('btn-salir-antes').onclick = () => { cerrar(); sonido?.efecto('clic'); alSalir(p); };
  $('btn-empezar-antes').onclick = () => {
    sonido?.efecto('clic');
    sonido?.musica(true);
    verPartida(true);
    $('antes-tema').textContent = 'Toca el que pasó primero';
    $('antes-pregunta').textContent = '¿Qué fue antes?';
    document.addEventListener('keydown', tecla);
    pintarPareja();
    $('antes-panel').focus({ preventScroll: true });
  };

  // Antes de empezar: las reglas.
  pintarMarcador();
  pintarLinea();
  verPartida(false);
  $('antes-tema').textContent = 'Cómo se juega';
  $('antes-pregunta').textContent = `Salen dos hechos y eliges el que pasó primero. Cada acierto va a tu línea del tiempo, y cada vez están más juntos. Tienes ${ANTES.vidas} vidas.`;
  presentador.expresion('burlon');
  hablar?.decir(presentador.decir('inicioAntes', vars));
}
