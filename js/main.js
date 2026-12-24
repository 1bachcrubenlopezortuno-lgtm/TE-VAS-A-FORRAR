// Arranque: carga los datos, prepara pantallas y une todas las piezas.
import { crearRng, semillaNueva } from './aleatorio.js';
import { crearAlmacen } from './almacen.js';
import { crearFrasero } from './frases.js';
import { crearPartida, aciertos, premioFinal, premioPorResultado } from './partida.js';
import { TEMAS, NOMBRES_TEMA, ICONOS_TEMA } from './config.js';
import { seleccionarPreguntas, seleccionarSupervivencia, seleccionarPorTema, buscarPorIds } from './seleccion.js';
import { leerRetoDeHash, recortarApodo } from './reto.js';
import { seleccionarAfirmaciones, crearPartidaTrola } from './trola.js';
import { validarPreguntas, validarTramos, validarAfirmaciones, validarFrases, validarPersonajes } from './validar.js';
import { euros, puntos } from './formato.js';
import { crearSonido } from './sonido.js';
import { crearVoz } from './voz.js';
import { crearPresentador } from './ui/presentador.js';
import { precargar } from './ui/avatares.js';
import { mostrar } from './ui/pantallas.js';
import { prepararVinetas, cerrarVineta } from './ui/vinetas.js';
import { iniciarJuego } from './ui/juego.js';
import { iniciarTrola } from './ui/trola.js';
import { mostrarFinal } from './ui/final.js';

const $ = (id) => document.getElementById(id);

async function cargar(ruta) {
  const r = await fetch(ruta, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`No se pudo cargar ${ruta} (${r.status})`);
  return r.json();
}

function mostrarError(lineas) {
  const e = $('error-datos');
  e.textContent = `Algo falla en los datos del juego: ${lineas.slice(0, 5).join(' · ')}${lineas.length > 5 ? ' …' : ''}`;
  e.hidden = false;
  $('form-inicio').hidden = true;
}

async function arrancar() {
  let banco, frases, personajes, afirmaciones;
  try {
    [banco, frases, personajes, afirmaciones] = await Promise.all([
      cargar('datos/preguntas.json'), cargar('datos/frases.json'), cargar('datos/personajes.json'),
      cargar('datos/afirmaciones.json'),
    ]);
  } catch (e) {
    mostrarError([e.message]);
    return;
  }
  const errores = [...validarPreguntas(banco), ...validarTramos(banco), ...validarAfirmaciones(afirmaciones, banco), ...validarFrases(frases), ...validarPersonajes(personajes)];
  if (errores.length) { mostrarError(errores); return; }

  const almacen = crearAlmacen();
  const sonido = crearSonido(almacen);
  const voz = crearVoz(almacen);
  const hablar = { decir: (t) => { if (!sonido.silenciado()) voz.decir(t); }, callar: () => voz.callar() };
  const rngFrases = crearRng(semillaNueva());
  const frasero = crearFrasero(frases, rngFrases);
  const presInicio = crearPresentador($('presentador-inicio'), personajes, frasero, hablar);
  const presJuego = crearPresentador($('presentador-juego'), personajes, frasero, hablar);
  // En «¿Verdad o trola?» la voz lee las afirmaciones; los comentarios de Omar van solo por escrito.
  const presTrola = crearPresentador($('presentador-trola'), personajes, frasero);
  const presFinal = crearPresentador($('presentador-final'), personajes, frasero, hablar);
  precargar(personajes);
  prepararVinetas();

  // Silencio
  const btnSil = $('btn-silencio');
  const pintarSilencio = () => {
    const s = sonido.silenciado();
    btnSil.textContent = s ? '🔇' : '🔊';
    btnSil.setAttribute('aria-pressed', String(s));
    btnSil.setAttribute('aria-label', s ? 'Activar sonido' : 'Silenciar sonido');
  };
  btnSil.onclick = () => { sonido.silenciar(!sonido.silenciado()); if (sonido.silenciado()) voz.callar(); pintarSilencio(); };
  pintarSilencio();

  // Voz de Omar
  const btnVoz = $('btn-voz');
  const pintarVoz = () => {
    const on = voz.activa();
    btnVoz.setAttribute('aria-pressed', String(on));
    btnVoz.setAttribute('aria-label', on ? 'Quitar la voz de Omar' : 'Poner la voz de Omar');
  };
  btnVoz.hidden = !voz.disponible();
  btnVoz.onclick = () => { voz.activar(!voz.activa()); pintarVoz(); };
  pintarVoz();

  let reto = null;

  function pintarRecords() {
    const poner = (id, texto) => { $(id).hidden = !texto; $(id).textContent = texto ? `🏆 ${texto}` : ''; };
    const mejor = almacen.leerMejor();
    poner('mejor', mejor && `Tu mejor marca: ${euros(mejor.premio)} (${mejor.aciertos} de 15)`);
    const sup = almacen.leerRecord('supervivencia');
    poner('record-supervivencia', sup && `Tu récord: ${sup === 1 ? '1 acierto' : `${sup} aciertos`}`);
    const trola = almacen.leerRecord('trola');
    poner('record-trola', trola && `Tu récord: ${puntos(trola)}`);
    const jugados = TEMAS.filter((t) => almacen.leerRecord(`tema:${t}`) > 0).length;
    poner('record-temas', jugados && `Temas con récord: ${jugados} de ${TEMAS.length}`);

    $('lista-temas').replaceChildren(...TEMAS.map((t) => {
      const b = document.createElement('button');
      b.type = 'submit';
      b.value = `tema:${t}`;
      b.className = 'tema-btn';
      const r = almacen.leerRecord(`tema:${t}`);
      b.innerHTML = '<span class="tema-icono" aria-hidden="true"></span><strong></strong><span class="modo-record"></span>';
      b.querySelector('.tema-icono').textContent = ICONOS_TEMA[t];
      b.querySelector('strong').textContent = NOMBRES_TEMA[t];
      b.querySelector('.modo-record').textContent = r ? `🏆 ${r} de 10` : 'Sin récord';
      return b;
    }));
  }

  function quitarReto() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    reto = null;
  }

  function prepararInicio() {
    reto = null;
    const aviso = $('aviso-reto');
    aviso.hidden = true;
    if (/^#reto=/.test(location.hash)) {
      const r = leerRetoDeHash(location.hash);
      if (r && buscarPorIds(banco, r.ids)) {
        reto = r;
        const suyo = premioPorResultado(r.aciertos, r.estado);
        aviso.textContent = `⚔️ ${r.apodo} te reta: sacó ${euros(suyo)} (${r.aciertos} de 15). Mismas preguntas. ¿Le superas?`;
      } else {
        aviso.textContent = 'Este reto ya no vale. ¡Juega una normal!';
      }
      aviso.hidden = false;
    }
    pintarRecords();
    $('menu-reto').hidden = !reto;
    $('menu-modos').hidden = Boolean(reto);
    $('menu-temas').hidden = true;
    $('apodo').value = almacen.leerApodo();
    presInicio.expresion(reto ? 'burlon' : 'neutral');
    presInicio.decirTexto(reto
      ? `Uy, uy… ${reto.apodo} dice que no le ganas. ¿Vas a dejar que se ría de ti?`
      : '¡Bienvenido al concurso donde te vas a forrar… o no! Dime cómo te llamas y elige modo.');
    mostrar('inicio');
  }

  function empezarTrola(apodo) {
    const semilla = semillaNueva();
    const p = crearPartidaTrola(seleccionarAfirmaciones(afirmaciones, banco, crearRng(semilla), almacen.leerVistas()), semilla);
    const anotar = () => almacen.anotarVistas(p.preguntas.slice(0, p.indice + 1).map((a) => a.id));
    mostrar('trola');
    iniciarTrola(p, {
      presentador: presTrola, hablar, sonido, apodo,
      alSalir() { if (p.indice > 0) anotar(); prepararInicio(); },
      alTerminar() {
        anotar();
        const esRecord = almacen.guardarRecord('trola', p.puntos);
        mostrar('final');
        mostrarFinal(p, {
          apodo, reto: null, tema: null, record: almacen.leerRecord('trola'), esRecord, presentador: presFinal, sonido,
          alJugarOtra() { empezarTrola(apodo); },
          alMenu() { prepararInicio(); },
        });
      },
    });
  }

  /** `eleccion`: 'clasico', 'supervivencia' o 'tema:<tema>'. Un reto se juega siempre en clásico. */
  function empezar(apodo, eleccion) {
    const tema = !reto && eleccion.startsWith('tema:') ? eleccion.slice(5) : null;
    const modo = tema ? 'temas' : !reto && eleccion === 'supervivencia' ? 'supervivencia' : 'clasico';
    const semilla = reto ? reto.semilla : semillaNueva();
    const rng = crearRng(semilla);
    const vistas = almacen.leerVistas();
    const preguntas = reto ? buscarPorIds(banco, reto.ids)
      : modo === 'supervivencia' ? seleccionarSupervivencia(banco, rng, vistas)
        : modo === 'temas' ? seleccionarPorTema(banco, tema, rng, vistas)
          : seleccionarPreguntas(banco, rng, vistas);
    const p = crearPartida(preguntas, semilla, { modo });
    if (modo !== 'supervivencia') almacen.anotarVistas(preguntas.map((q) => q.id));
    const retoJugado = reto;
    mostrar('juego');
    iniciarJuego(p, {
      presentador: presJuego,
      sonido,
      personajes,
      banco,
      rng: crearRng(semillaNueva()),
      apodo,
      alTerminar(partida) {
        cerrarVineta();
        const n = aciertos(partida);
        const clave = tema ? `tema:${tema}` : modo;
        let esRecord = false;
        if (modo === 'clasico') almacen.guardarSiMejor({ aciertos: n, premio: premioFinal(partida) });
        else esRecord = almacen.guardarRecord(clave, n);
        // En supervivencia la lista es todo el banco: solo se anotan las que han salido.
        if (modo === 'supervivencia') almacen.anotarVistas(partida.preguntas.slice(0, partida.indice + 1).map((q) => q.id));
        mostrar('final');
        mostrarFinal(partida, {
          apodo, reto: retoJugado, tema, record: almacen.leerRecord(clave), esRecord, presentador: presFinal, sonido,
          alJugarOtra() { quitarReto(); empezar(apodo, eleccion); },
          alMenu() { quitarReto(); prepararInicio(); },
        });
      },
    });
  }

  $('form-inicio').onsubmit = (ev) => {
    ev.preventDefault();
    const apodo = recortarApodo($('apodo').value.trim()) || 'Concursante';
    almacen.guardarApodo(apodo);
    sonido.efecto('clic');
    const eleccion = ev.submitter?.value || 'clasico';
    if (eleccion === 'trola' && !reto) empezarTrola(apodo);
    else empezar(apodo, eleccion);
  };
  $('btn-sin-reto').onclick = () => { sonido.efecto('clic'); quitarReto(); prepararInicio(); };
  $('btn-temas').onclick = () => {
    sonido.efecto('clic');
    $('menu-modos').hidden = true;
    $('menu-temas').hidden = false;
    $('titulo-temas').focus({ preventScroll: true });
  };
  $('btn-volver-modos').onclick = () => {
    sonido.efecto('clic');
    $('menu-temas').hidden = true;
    $('menu-modos').hidden = false;
    $('btn-temas').focus({ preventScroll: true });
  };

  window.addEventListener('hashchange', () => { if ($('juego').hidden && $('trola').hidden) prepararInicio(); });
  prepararInicio();
}

arrancar();
