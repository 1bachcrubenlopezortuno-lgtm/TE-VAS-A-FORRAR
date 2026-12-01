// Arranque: carga los datos, prepara pantallas y une todas las piezas.
import { crearRng, semillaNueva } from './aleatorio.js';
import { crearAlmacen } from './almacen.js';
import { crearFrasero } from './frases.js';
import { crearPartida, aciertos, premioFinal, premioPorResultado } from './partida.js';
import { seleccionarPreguntas, buscarPorIds } from './seleccion.js';
import { leerRetoDeHash, recortarApodo } from './reto.js';
import { validarPreguntas, validarTramos, validarFrases, validarPersonajes } from './validar.js';
import { euros } from './formato.js';
import { crearSonido } from './sonido.js';
import { crearVoz } from './voz.js';
import { crearPresentador } from './ui/presentador.js';
import { precargar } from './ui/avatares.js';
import { mostrar } from './ui/pantallas.js';
import { prepararVinetas, cerrarVineta } from './ui/vinetas.js';
import { iniciarJuego } from './ui/juego.js';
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
  let banco, frases, personajes;
  try {
    [banco, frases, personajes] = await Promise.all([
      cargar('datos/preguntas.json'), cargar('datos/frases.json'), cargar('datos/personajes.json'),
    ]);
  } catch (e) {
    mostrarError([e.message]);
    return;
  }
  const errores = [...validarPreguntas(banco), ...validarTramos(banco), ...validarFrases(frases), ...validarPersonajes(personajes)];
  if (errores.length) { mostrarError(errores); return; }

  const almacen = crearAlmacen();
  const sonido = crearSonido(almacen);
  const voz = crearVoz(almacen);
  const hablar = { decir: (t) => { if (!sonido.silenciado()) voz.decir(t); } };
  const rngFrases = crearRng(semillaNueva());
  const frasero = crearFrasero(frases, rngFrases);
  const presInicio = crearPresentador($('presentador-inicio'), personajes, frasero, hablar);
  const presJuego = crearPresentador($('presentador-juego'), personajes, frasero, hablar);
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
    const mejor = almacen.leerMejor();
    $('mejor').hidden = !mejor;
    if (mejor) $('mejor').textContent = `Tu mejor marca: ${euros(mejor.premio)} (${mejor.aciertos} de 15)`;
    $('apodo').value = almacen.leerApodo();
    presInicio.expresion(reto ? 'burlon' : 'neutral');
    presInicio.decirTexto(reto
      ? `Uy, uy… ${reto.apodo} dice que no le ganas. ¿Vas a dejar que se ría de ti?`
      : '¡Bienvenido al concurso donde te vas a forrar… o no! ¿Cómo te llamas, artista?');
    mostrar('inicio');
  }

  function empezar(apodo) {
    const semilla = reto ? reto.semilla : semillaNueva();
    const preguntas = reto
      ? buscarPorIds(banco, reto.ids)
      : seleccionarPreguntas(banco, crearRng(semilla), almacen.leerVistas());
    const p = crearPartida(preguntas, semilla);
    almacen.anotarVistas(preguntas.map((q) => q.id));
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
        almacen.guardarSiMejor({ aciertos: aciertos(partida), premio: premioFinal(partida) });
        mostrar('final');
        mostrarFinal(partida, {
          apodo, reto: retoJugado, presentador: presFinal, sonido,
          alJugarOtra() {
            if (location.hash) history.replaceState(null, '', location.pathname + location.search);
            prepararInicio();
          },
        });
      },
    });
  }

  $('form-inicio').onsubmit = (ev) => {
    ev.preventDefault();
    const apodo = recortarApodo($('apodo').value.trim()) || 'Concursante';
    almacen.guardarApodo(apodo);
    sonido.efecto('clic');
    empezar(apodo);
  };

  window.addEventListener('hashchange', () => { if ($('juego').hidden) prepararInicio(); });
  prepararInicio();
}

arrancar();
