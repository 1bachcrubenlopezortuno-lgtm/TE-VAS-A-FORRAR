// Pantalla final: resultado, récord o comparación con el reto, retar y compartir.
import { aciertos as contarAciertos, premioFinal, premioPorResultado, compararResultados } from '../partida.js';
import { enlaceReto, textoComparacion } from '../reto.js';
import { momentoFinal } from '../frases.js';
import { dibujarTarjeta, tarjetaComoBlob, textosClasico } from '../tarjeta.js';
import { euros, puntos } from '../formato.js';
import { NOMBRES_TEMA } from '../config.js';

const $ = (id) => document.getElementById(id);

const TITULOS = { ganado: '¡¡MILLONARIO!!', plantado: 'Te has plantado', fallado: '¡Cataplán!' };

function avisar(texto) {
  const a = $('aviso-copiado');
  a.textContent = texto;
  a.hidden = false;
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => { a.hidden = true; }, 6000);
}

async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}

/** Títulos y textos de la pantalla final en los modos sin premios. */
function resultadoSinPremio(p, tema, n, record, esRecord) {
  if (p.modo === 'trola') {
    const total = p.preguntas.length;
    return {
      titulo: n === total ? '¡No hay quien te engañe!' : n >= 14 ? 'Detector de trolas' : n >= 10 ? 'Te la cuelan a medias' : 'Te lo crees todo',
      grande: puntos(p.puntos),
      marca: `${n} de ${total} · mejor racha: ${p.mejorRacha} · ${esRecord ? '🏆 ¡Nuevo récord!' : record > 0 ? `Tu récord: ${puntos(record)}` : '¡A la próxima estrenas récord!'}`,
      bueno: n >= 14, momento: 'finalTrola',
      resumen: '¿Verdad o trola?', nota: `${n} de ${total} acertadas · racha de ${p.mejorRacha}`,
      texto: `He sacado ${puntos(p.puntos)} en ¿Verdad o trola? de ¿Te Vas a Forrar? ¿Me superas?`,
    };
  }
  if (p.modo === 'quien') {
    const total = p.preguntas.length;
    return {
      titulo: p.puntos >= 4000 ? '¡Lo tuyo es espiar!' : p.puntos >= 2500 ? 'Buen detective' : p.puntos >= 1200 ? 'Detective en prácticas' : 'No conoces a nadie',
      grande: puntos(p.puntos),
      marca: `${n} de ${total} · con una sola pista: ${p.aLaPrimera} · ${esRecord ? '🏆 ¡Nuevo récord!' : record > 0 ? `Tu récord: ${puntos(record)}` : '¡A la próxima estrenas récord!'}`,
      bueno: p.puntos >= 2500, momento: 'finalQuien',
      resumen: '¿Quién soy?', nota: `${n} de ${total} personajes adivinados`,
      texto: `He sacado ${puntos(p.puntos)} en ¿Quién soy? de ¿Te Vas a Forrar? ¿Me superas?`,
    };
  }
  const cuantos = n === 1 ? '1 acierto' : `${n} aciertos`;
  const marca = esRecord ? '🏆 ¡Nuevo récord!' : record > 0 ? `Tu récord: ${record}` : '¡A la próxima estrenas récord!';
  if (p.modo === 'temas') {
    const total = p.preguntas.length;
    return {
      titulo: NOMBRES_TEMA[tema], grande: `${n} de ${total}`, marca, bueno: n >= 7, momento: 'finalTemas',
      resumen: NOMBRES_TEMA[tema], nota: n === total ? 'Pleno absoluto' : 'Modo por temas',
      texto: `He acertado ${n} de ${total} en ${NOMBRES_TEMA[tema]} jugando a ¿Te Vas a Forrar? ¿Me superas?`,
    };
  }
  if (p.modo === 'antes') {
    return {
      titulo: p.estado === 'ganado' ? '¡Eres un libro de Historia!' : n >= 20 ? 'Memoria de elefante' : n >= 10 ? 'Buena cronología' : 'Perdido en el tiempo',
      grande: cuantos, marca, bueno: n >= 10, momento: 'finalAntes',
      resumen: '¿Qué fue antes?', nota: `Llegó a la ronda ${p.ronda}`,
      texto: `He ordenado bien ${n === 1 ? '1 pareja de hechos' : `${n} parejas de hechos`} en ¿Qué fue antes? de ¿Te Vas a Forrar? ¿Me superas?`,
    };
  }
  return {
    titulo: p.estado === 'plantado' ? 'Lo dejas aquí' : p.estado === 'ganado' ? '¡Has acabado con todas!' : '¡Sin vidas!',
    grande: cuantos, marca, bueno: n >= 15, momento: 'finalSupervivencia',
    resumen: 'Supervivencia', nota: `Llegó a la pregunta ${p.indice + 1}`,
    texto: `He aguantado ${cuantos} en el modo supervivencia de ¿Te Vas a Forrar? ¿Me superas?`,
  };
}

/**
 * deps: { apodo, reto (o null), tema (o null), record, esRecord, presentador, sonido, alJugarOtra(), alMenu() }
 */
export function mostrarFinal(p, deps) {
  const { apodo, reto, tema, record, esRecord, presentador, sonido, alJugarOtra, alMenu } = deps;
  const clasico = p.modo === 'clasico';
  const n = contarAciertos(p);
  const premio = clasico ? premioFinal(p) : 0;
  const vars = { apodo, premio: ['trola', 'quien'].includes(p.modo) ? puntos(p.puntos) : euros(premio) };
  const sin = clasico ? null : resultadoSinPremio(p, tema, n, record, esRecord);

  $('final-titulo').textContent = sin?.titulo ?? TITULOS[p.estado] ?? '';
  $('final-premio').textContent = sin?.grande ?? euros(premio);
  $('btn-retar').hidden = !clasico;
  $('aviso-copiado').hidden = true;

  const comp = $('final-comparacion');
  comp.hidden = !reto && !sin;
  if (sin) comp.textContent = sin.marca;
  if (reto) {
    const suyo = { aciertos: reto.aciertos, premio: premioPorResultado(reto.aciertos, reto.estado) };
    const r = compararResultados({ aciertos: n, premio }, suyo);
    comp.textContent = textoComparacion(r, reto.apodo, reto.aciertos);
  }

  const bueno = sin ? sin.bueno || esRecord : p.estado === 'ganado' || n >= 10;
  presentador.expresion(p.estado === 'ganado' ? 'nomelocreo' : bueno ? 'contento' : 'burlon');
  const frase = presentador.decir(sin ? (esRecord ? 'record' : sin.momento) : momentoFinal(p.estado, n), vars);

  const resultadoReto = { apodo, aciertos: n, estado: p.estado, semilla: p.semilla, ids: p.preguntas.map((q) => q.id) };
  const base = `${location.origin}${location.pathname}`;
  const textoCompartir = sin?.texto;
  const textoReto = `He sacado ${euros(premio)} en ¿Te Vas a Forrar? con las mismas 15 preguntas. ¿Me superas?`;

  $('btn-retar').onclick = async () => {
    sonido?.efecto('clic');
    const url = enlaceReto(base, resultadoReto);
    if (navigator.share) {
      try { await navigator.share({ title: '¿Te Vas a Forrar?', text: textoReto, url }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    if (await copiar(`${textoReto} ${url}`)) avisar('¡Enlace copiado! Pégaselo a tus colegas.');
    else avisar(`Copia este enlace y mándalo: ${url}`);
  };

  $('btn-compartir').onclick = async () => {
    sonido?.efecto('clic');
    const canvas = dibujarTarjeta(document.createElement('canvas'), { apodo, frase, ...(sin ?? textosClasico({ aciertos: n, premio, estado: p.estado })) });
    const blob = await tarjetaComoBlob(canvas);
    if (!blob) { avisar('No he podido crear la imagen.'); return; }
    const archivo = new File([blob], 'te-vas-a-forrar.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], text: textoCompartir ?? textoReto }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = archivo.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    avisar('Imagen descargada. ¡Súbela donde quieras!');
  };

  $('btn-otra').onclick = () => { sonido?.efecto('clic'); alJugarOtra(); };
  $('btn-menu').onclick = () => { sonido?.efecto('clic'); alMenu(); };
}
