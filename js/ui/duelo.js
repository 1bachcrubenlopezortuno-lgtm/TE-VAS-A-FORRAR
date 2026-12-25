// Pantalla del duelo 1 contra 1: preparar, pasarse el móvil, jugar el turno y resultado.
import { crearDuelo, turnoActual, datosModo, temasPosibles, crearTurno, itemActual, valorItem, otraPista, responderTurno, siguienteItem, apuntarTurno, totales, ganador } from '../duelo.js';
import { DUELO, EDADES, NOMBRES_TEMA, ICONOS_TEMA } from '../config.js';
import { edadValida } from '../edad.js';
import { anoTexto, anosEntre } from '../antes.js';
import { momentoTrola } from '../trola.js';
import { crearBuscador } from '../buscador.js';
import { puntos as conPuntos, letra } from '../formato.js';
import { recortarApodo } from '../reto.js';
import { crearCuadroNombre, conRaton } from './cuadro-nombre.js';
import { lanzarOnomatopeya } from './juego.js';

const $ = (id) => document.getElementById(id);
const PANELES = ['duelo-preparar', 'duelo-pase', 'duelo-prueba', 'duelo-final'];
const cifra = (n) => conPuntos(n).split(' ')[0];

/**
 * deps: { presentador, hablar, sonido, apodo, edad, rng, datos, leerVistas(), alVer(tipo, ids), alSalir() }
 * `datos` son los de crearTurno; `alVer` apunta lo que ha salido ('preguntas', 'quien' o 'antes').
 */
export function iniciarDuelo(deps) {
  const { presentador, hablar, sonido, rng, datos, leerVistas, alVer, alSalir } = deps;
  let d = null; // el duelo
  let t = null; // el turno que se está jugando
  let usados = new Set();
  let temasJugados = [];
  let reloj = null;
  let avisoSalir = null;
  const nombre = (j) => d.jugadores[j].nombre;
  const vars = () => ({ apodo: d && turnoActual(d) ? nombre(turnoActual(d).jugador) : deps.apodo });
  const cuadro = crearCuadroNombre({
    form: $('duelo-form'), cuadro: $('duelo-texto'), lista: $('duelo-sugerencias'), pega: $('duelo-pega'),
    buscador: crearBuscador(datos.fichas.map((f) => f.nombre)), alElegir: contestar,
  });

  function ver(panel) {
    for (const id of PANELES) $(id).hidden = id !== panel;
    $('duelo-marcador').hidden = panel === 'duelo-preparar';
    window.scrollTo({ top: 0 });
  }

  // ----- Preparar -----
  function opciones(select, lista, elegida) {
    select.replaceChildren(...lista.map(([valor, texto]) => new Option(texto, valor, false, valor === elegida)));
  }

  function preparar() {
    ver('duelo-preparar');
    $('duelo-ronda').textContent = '1 contra 1';
    const edades = EDADES.map((e) => [e.id, e.nombre]);
    $('duelo-nombre-0').value = deps.apodo;
    opciones($('duelo-edad-0'), edades, deps.edad);
    opciones($('duelo-edad-1'), edades, deps.edad);
    opciones($('duelo-eleccion'), [['mezcla', `🎲 Mezcla de los ${Object.keys(DUELO.modos).length} modos`],
      ...Object.entries(DUELO.modos).map(([id, m]) => [id, `${m.icono} ${m.nombre}: ${DUELO.rondas} rondas`])], 'mezcla');
    presentador.expresion('burlon');
    hablar?.decir(presentador.decir('inicioDuelo', vars()));
  }

  function empezar(jugadores, eleccion) {
    d = crearDuelo(jugadores, eleccion, rng);
    usados = new Set();
    temasJugados = [];
    sonido?.musica(true);
    pase();
  }

  // ----- Marcador -----
  function pintarMarcador() {
    const suma = totales(d);
    const turno = turnoActual(d);
    const enJuego = t && !t.terminado && t.modo !== 'desempate' ? t.puntos : 0;
    [0, 1].forEach((j) => {
      const chip = $(`duelo-chip-${j}`);
      const toca = turno?.jugador === j;
      const total = suma[j] + (toca ? enJuego : 0);
      chip.querySelector('.nombre').textContent = nombre(j);
      chip.querySelector('strong').textContent = cifra(total);
      chip.classList.toggle('toca', toca);
      chip.setAttribute('aria-label', `${nombre(j)}: ${conPuntos(total)}${toca ? ', le toca' : ''}`);
    });
    if (!turno) return;
    $('duelo-ronda').textContent = turno.modo === 'desempate' ? 'Desempate' : `Ronda ${turno.ronda + 1} de ${d.rondas.filter((r) => r.modo !== 'desempate').length}`;
  }

  // ----- Entre turnos -----
  function pase(anterior = '') {
    t = null;
    ver('duelo-pase');
    pintarMarcador();
    const { modo, jugador } = turnoActual(d);
    const m = datosModo(modo);
    $('duelo-anterior').textContent = anterior;
    $('duelo-anterior').hidden = !anterior;
    $('duelo-modo').textContent = `${m.icono} ${m.nombre}`;
    $('duelo-reglas').textContent = m.reglas;
    $('duelo-temas').hidden = true;
    $('btn-turno').hidden = false;
    if (modo === 'temas') elegirTema(jugador);
    else esperar(jugador);
    if (anterior || modo === 'desempate') {
      presentador.expresion('burlon');
      presentador.decir(modo === 'desempate' ? 'desempateDuelo' : 'paseDuelo', vars());
    }
  }

  function esperar(jugador, tema) {
    $('duelo-toca').textContent = tema ? `${nombre(jugador)}, te ha tocado: ${ICONOS_TEMA[tema]} ${NOMBRES_TEMA[tema]}` : `Le toca a ${nombre(jugador)}`;
    $('duelo-temas').hidden = true;
    const b = $('btn-turno');
    b.hidden = false;
    b.textContent = `Soy ${nombre(jugador)}, ¡vamos!`;
    b.onclick = () => { sonido?.efecto('clic'); jugar(jugador, tema); };
    b.focus({ preventScroll: true });
  }

  /** El tema lo elige el rival. */
  function elegirTema(jugador) {
    $('duelo-toca').textContent = `${nombre(1 - jugador)}, elige el tema que va a sufrir ${nombre(jugador)}`;
    $('btn-turno').hidden = true;
    $('duelo-temas').hidden = false;
    $('duelo-temas').replaceChildren(...temasPosibles(rng, temasJugados).map((tema) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tema-btn';
      b.innerHTML = '<span class="tema-icono" aria-hidden="true"></span><strong></strong>';
      b.querySelector('.tema-icono').textContent = ICONOS_TEMA[tema];
      b.querySelector('strong').textContent = NOMBRES_TEMA[tema];
      b.onclick = () => { sonido?.efecto('clic'); temasJugados.push(tema); esperar(jugador, tema); };
      return b;
    }));
    $('duelo-pase').focus({ preventScroll: true });
  }

  // ----- El turno -----
  function jugar(jugador, tema) {
    t = crearTurno(turnoActual(d).modo, { edad: d.jugadores[jugador].edad, tema, rng, usados, vistas: leerVistas() }, datos);
    ver('duelo-prueba');
    pintarPrueba();
  }

  function pintarOpciones(item) {
    const caja = $('duelo-opciones');
    caja.className = { trola: 'trola-botones', antes: 'hechos' }[item.tipo] ?? 'respuestas';
    caja.hidden = item.tipo === 'quien';
    caja.replaceChildren(...(item.opciones ?? []).map((texto, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      if (item.tipo === 'trola') {
        b.className = `btn-vt ${i ? 'btn-trola' : 'btn-verdad'}`;
        b.textContent = texto;
      } else {
        b.className = item.tipo === 'antes' ? 'respuesta hecho' : 'respuesta';
        b.innerHTML = item.tipo === 'antes' ? '<span class="texto"></span><strong class="ano">¿?</strong>' : `<span class="letra">${letra(i)}</span><span class="texto"></span>`;
        b.querySelector('.texto').textContent = texto;
      }
      b.onclick = () => contestar(i);
      return b;
    }));
  }

  /** Las pistas sin destapar ocupan su sitio, para que nada se mueva al pedir otra. */
  function pintarPistas(item) {
    const valores = DUELO.modos.quien.puntos;
    $('duelo-pistas').replaceChildren(...item.pistas.map((texto, i) => {
      const li = document.createElement('li');
      const vista = i < t.pistas;
      li.textContent = vista || t.respondida ? texto : `🔒 ${valores[i]} puntos`;
      li.className = vista ? (i === t.pistas - 1 && !t.respondida ? 'nueva' : '') : t.respondida ? 'sobrante' : 'tapada';
      if (!vista && !t.respondida) li.setAttribute('aria-hidden', 'true');
      return li;
    }));
    const b = $('btn-pista-duelo');
    const quedan = t.pistas < item.pistas.length;
    b.disabled = !quedan;
    b.textContent = quedan ? `🔎 Otra pista (−${valores[t.pistas - 1] - valores[t.pistas]})` : 'No quedan pistas';
  }

  function pintarCabecera(item) {
    const partes = [`${t.indice + 1} de ${t.items.length}`];
    if (item.tema) partes.push(NOMBRES_TEMA[item.tema]);
    if (t.modo !== 'desempate') partes.push(conPuntos(valorItem(t)));
    $('duelo-tema').textContent = t.items.length === 1 ? partes.slice(1).join(' · ') : partes.join(' · ');
  }

  function pintarPrueba() {
    const item = itemActual(t);
    const quien = item.tipo === 'quien';
    pintarMarcador();
    pintarCabecera(item);
    $('duelo-pregunta').textContent = quien ? '¿Quién soy?' : item.tipo === 'antes' ? '¿Qué fue antes?' : item.texto;
    pintarOpciones(item);
    $('duelo-pistas').hidden = !quien;
    $('btn-pista-duelo').hidden = !quien;
    $('duelo-form').hidden = !quien;
    if (quien) { pintarPistas(item); cuadro.limpiar(); }
    $('duelo-resultado').textContent = '';
    $('duelo-resultado').className = 'trola-resultado';
    $('duelo-curiosidad').hidden = true;
    $('btn-siguiente-duelo').hidden = true;
    presentador.expresion('neutral');
    sonido?.tension(t.modo === 'desempate' ? 2 : Math.floor((t.indice * 3) / t.items.length));
    hablar?.decir(quien ? item.pistas[0] : item.tipo === 'antes' ? `¿Qué pasó antes? ¿${item.opciones[0]}, o ${item.opciones[1]}?` : item.texto);
    pintarReloj(item.tiempo);
    $('duelo-reloj').hidden = !item.tiempo;
    (quien && conRaton() ? $('duelo-texto') : $('duelo-panel')).focus({ preventScroll: true });
    $('duelo-panel').scrollIntoView({ block: 'nearest' });
  }

  function pintarReloj(ms) {
    clearTimeout(reloj);
    const barra = $('duelo-reloj').firstElementChild;
    barra.style.animation = 'none';
    if (!ms) return;
    void barra.offsetWidth; // reinicia la animación
    barra.style.setProperty('--reloj', `${ms}ms`);
    barra.style.animation = `vaciar ${ms}ms linear forwards`;
    reloj = setTimeout(() => contestar(null), ms);
  }

  function momento(item, acierto, respuesta) {
    if (item.tipo === 'trola') return momentoTrola({ acierto, tiempo: respuesta !== null, verdad: item.correcta === 0, racha: 0 });
    if (item.tipo === 'quien') return !acierto ? 'quienFallo' : t.pistas === 1 ? 'quienPrimera' : 'quienAcierto';
    if (item.tipo === 'antes') return acierto ? 'antesAcierto' : 'antesFallo';
    return acierto ? 'acierto' : 'fallo';
  }

  function textoResultado(item, acierto, respuesta) {
    const marca = acierto ? '✅' : respuesta === null && item.tiempo ? '⏰ ¡Tiempo!' : '❌';
    if (item.tipo === 'trola') return `${marca} ${item.correcta === 0 ? 'Era verdad.' : `Era trola. ${item.correccion}`}`;
    if (item.tipo === 'quien') return acierto ? `✅ ¡Era ${item.nombre}!` : respuesta ? `❌ Has dicho ${respuesta}. Era ${item.nombre}.` : `❌ Era ${item.nombre}.`;
    if (item.tipo === 'antes') return `${marca} Primero: ${item.opciones[item.correcta]}. ${item.hechos.some((h) => h.aprox) ? 'Unos ' : ''}${anosEntre(...item.hechos)} años de diferencia.`;
    return acierto ? '✅ ¡Correcto!' : `❌ Era: ${item.opciones[item.correcta]}.`;
  }

  function contestar(respuesta) {
    if (!t) return;
    const item = itemActual(t);
    const r = responderTurno(t, respuesta);
    if (!r) return;
    clearTimeout(reloj);
    $('duelo-reloj').firstElementChild.style.animationPlayState = 'paused';
    hablar?.callar();
    [...$('duelo-opciones').children].forEach((b, i) => {
      b.disabled = true;
      if (item.tipo === 'trola') { b.classList.toggle('elegido', i === respuesta); return; }
      if (item.tipo === 'antes') b.querySelector('.ano').textContent = anoTexto(item.hechos[i]);
      if (i === item.correcta) b.classList.add('correcta');
      else if (i === respuesta) b.classList.add('incorrecta');
    });
    if (item.tipo === 'quien') {
      pintarPistas(item);
      $('duelo-form').hidden = true;
      $('btn-pista-duelo').hidden = true;
    }
    sonido?.efecto(r.acierto ? 'acierto' : 'fallo');
    lanzarOnomatopeya(!r.acierto ? (respuesta === null && item.tiempo ? '¡TIEMPO!' : '¡BOING!') : t.modo === 'desempate' ? '¡ZAS!' : `+${r.puntos}`, !r.acierto);
    presentador.expresion(r.acierto ? 'contento' : 'burlon');
    presentador.decir(momento(item, r.acierto, respuesta), vars());
    $('duelo-resultado').className = `trola-resultado ${r.acierto ? 'bien' : 'mal'}`;
    $('duelo-resultado').textContent = textoResultado(item, r.acierto, respuesta);
    $('duelo-curiosidad').hidden = !item.curiosidad;
    $('duelo-curiosidad').textContent = item.curiosidad ?? '';
    pintarMarcador();
    const sig = $('btn-siguiente-duelo');
    sig.textContent = t.ultima ? 'Acabar turno ➜' : 'Siguiente ➜';
    sig.hidden = false;
    sig.focus({ preventScroll: true });
    sig.scrollIntoView({ block: 'nearest' });
  }

  /** Apunta como vistas las pruebas que han llegado a salir. */
  function anotar() {
    if (t) alVer({ quien: 'quien', antes: 'antes' }[t.modo] ?? 'preguntas', t.items.slice(0, t.indice + 1).flatMap((i) => i.ids));
  }

  function siguiente() {
    if (!t?.respondida) return;
    sonido?.efecto('clic');
    if (siguienteItem(t)) { pintarPrueba(); return; }
    anotar();
    const { jugador, modo } = turnoActual(d);
    const { puntos, acertadas } = t;
    apuntarTurno(d, puntos);
    if (d.estado === 'terminado') { t = null; final(); return; }
    pase(modo === 'desempate' ? `${nombre(jugador)} ${acertadas ? 'ha acertado' : 'ha fallado'}.` : `${nombre(jugador)} se lleva ${conPuntos(puntos)}.`);
  }

  // ----- Resultado -----
  function final() {
    ver('duelo-final');
    pintarMarcador();
    parar();
    const g = ganador(d);
    const suma = totales(d);
    $('duelo-ronda').textContent = 'Resultado';
    $('duelo-ganador').textContent = `¡Gana ${nombre(g)}!`;
    $('duelo-tanteo').textContent = `${cifra(suma[g])} a ${cifra(suma[1 - g])}`;
    $('duelo-nota').hidden = suma[0] !== suma[1];
    const cab = [0, 1].map((j) => { const th = document.createElement('th'); th.scope = 'col'; th.textContent = nombre(j); return th; });
    const esquina = document.createElement('th');
    esquina.scope = 'col';
    esquina.textContent = 'Ronda';
    $('duelo-tabla').tHead.rows[0].replaceChildren(esquina, ...cab);
    $('duelo-tabla').tBodies[0].replaceChildren(...d.rondas.map((r) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      th.textContent = `${datosModo(r.modo).icono} ${datosModo(r.modo).nombre}`;
      tr.append(th, ...r.puntos.map((n, j) => {
        const td = document.createElement('td');
        td.textContent = r.modo === 'desempate' ? (n ? '✅' : '❌') : cifra(n);
        if (n > r.puntos[1 - j]) td.className = 'mejor';
        return td;
      }));
      return tr;
    }));
    sonido?.efecto('victoria');
    presentador.expresion('nomelocreo');
    hablar?.decir(presentador.decir('finalDuelo', { apodo: nombre(g) }));
    $('duelo-final').focus({ preventScroll: true });
  }

  function parar() {
    clearTimeout(reloj);
    sonido?.musica(false);
    hablar?.callar();
  }

  function tecla(ev) {
    if (!t || t.respondida || itemActual(t).tipo === 'quien' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const item = itemActual(t);
    const i = item.tipo === 'trola' ? 'vt'.indexOf(ev.key.toLowerCase()) : Number(ev.key) - 1;
    if (i >= 0 && i < item.opciones.length) contestar(i);
  }

  function salir() {
    clearTimeout(avisoSalir);
    document.removeEventListener('keydown', tecla);
    parar();
    anotar();
    t = null;
    alSalir();
  }

  const btnSalir = $('btn-salir-duelo');
  const textoSalir = '🏠 Salir';
  btnSalir.textContent = textoSalir;
  btnSalir.onclick = () => {
    sonido?.efecto('clic');
    // A medias pide confirmación: se perdería el duelo entero.
    if (d?.estado !== 'jugando' || btnSalir.textContent !== textoSalir) { salir(); return; }
    btnSalir.textContent = '¿Seguro? Toca otra vez y se acaba el duelo';
    avisoSalir = setTimeout(() => { btnSalir.textContent = textoSalir; }, 4000);
  };
  $('duelo-preparar').onsubmit = (ev) => {
    ev.preventDefault();
    sonido?.efecto('clic');
    const leer = (j) => ({ nombre: recortarApodo($(`duelo-nombre-${j}`).value.trim()) || `Jugador ${j + 1}`, edad: edadValida($(`duelo-edad-${j}`).value) });
    const jugadores = [leer(0), leer(1)];
    if (jugadores[0].nombre.toLowerCase() === jugadores[1].nombre.toLowerCase()) jugadores[1].nombre += ' 2';
    empezar(jugadores, $('duelo-eleccion').value);
  };
  $('btn-pista-duelo').onclick = () => {
    if (!t || !otraPista(t)) return;
    sonido?.efecto('clic');
    const item = itemActual(t);
    pintarPistas(item);
    pintarCabecera(item);
    $('duelo-aviso').textContent = `Pista ${t.pistas}: ${item.pistas[t.pistas - 1]}`;
    hablar?.decir(item.pistas[t.pistas - 1]);
    if (conRaton()) $('duelo-texto').focus({ preventScroll: true });
  };
  $('btn-rendirse-duelo').onclick = () => contestar(null);
  $('btn-siguiente-duelo').onclick = siguiente;
  $('btn-revancha').onclick = () => {
    sonido?.efecto('clic');
    // En la revancha empieza el otro.
    empezar([...d.jugadores].reverse(), d.eleccion);
  };
  $('btn-otro-duelo').onclick = () => { sonido?.efecto('clic'); d = null; preparar(); };
  document.addEventListener('keydown', tecla);
  preparar();
}
