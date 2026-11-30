// Pantalla final: premio, comparación con el reto, retar y compartir.
import { aciertos as contarAciertos, premioFinal, premioPorResultado, compararResultados } from '../partida.js';
import { enlaceReto } from '../reto.js';
import { dibujarTarjeta, tarjetaComoBlob } from '../tarjeta.js';
import { euros } from '../formato.js';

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

/**
 * deps: { apodo, reto (o null), presentador, almacen, sonido, alJugarOtra() }
 */
export function mostrarFinal(p, deps) {
  const { apodo, reto, presentador, sonido, alJugarOtra } = deps;
  const n = contarAciertos(p);
  const premio = premioFinal(p);
  const vars = { apodo, premio: euros(premio) };

  $('final-titulo').textContent = TITULOS[p.estado] ?? '';
  $('final-premio').textContent = euros(premio);
  $('aviso-copiado').hidden = true;

  const comp = $('final-comparacion');
  comp.hidden = !reto;
  if (reto) {
    const suyo = { aciertos: reto.aciertos, premio: premioPorResultado(reto.aciertos, reto.estado) };
    const r = compararResultados({ aciertos: n, premio }, suyo);
    comp.textContent = r > 0 ? `¡Le has ganado a ${reto.apodo}! (${euros(suyo.premio)}). Ya tienes pa vacilarle.`
      : r < 0 ? `${reto.apodo} te ha ganado con ${euros(suyo.premio)}. Toca revancha, illo.`
        : `Empate con ${reto.apodo}. Ni pa ti ni pa mí.`;
  }

  const bueno = p.estado === 'ganado' || n >= 10;
  presentador.expresion(p.estado === 'ganado' ? 'nomelocreo' : bueno ? 'contento' : 'burlon');
  const frase = presentador.decir(p.estado === 'ganado' ? 'victoria' : bueno ? 'finalBueno' : 'finalMalo', vars);

  const resultadoReto = { apodo, aciertos: n, estado: p.estado, semilla: p.semilla, ids: p.preguntas.map((q) => q.id) };
  const base = `${location.origin}${location.pathname}`;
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
    const canvas = dibujarTarjeta(document.createElement('canvas'), { apodo, aciertos: n, premio, frase, estado: p.estado });
    const blob = await tarjetaComoBlob(canvas);
    if (!blob) { avisar('No he podido crear la imagen, quillo.'); return; }
    const archivo = new File([blob], 'te-vas-a-forrar.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], text: textoReto }); return; } catch (e) { if (e?.name === 'AbortError') return; }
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
}
