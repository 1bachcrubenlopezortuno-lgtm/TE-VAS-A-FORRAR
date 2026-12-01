// El presentador: avatar con expresión, bocadillo y pullas cuando el jugador tarda.
import { TIEMPOS } from '../config.js';
import { pintarAvatar } from './avatares.js';

export function crearPresentador(contenedor, personajes, frasero, voz = null) {
  const datos = { id: 'presentador', ...personajes.presentador };
  contenedor.innerHTML = '<div class="avatar"></div><p class="bocadillo"><span class="nombre-personaje"></span><span class="texto"></span></p>';
  const avatar = contenedor.querySelector('.avatar');
  const bocadillo = contenedor.querySelector('.bocadillo');
  const texto = contenedor.querySelector('.texto');
  contenedor.querySelector('.nombre-personaje').textContent = datos.nombre;
  let temporizador = null;
  let actual = null;

  function decirTexto(t) {
    texto.textContent = t;
    voz?.decir(t);
    bocadillo.classList.remove('nuevo');
    void bocadillo.offsetWidth; // reinicia la animación
    bocadillo.classList.add('nuevo');
  }

  const api = {
    decir(momento, vars) {
      const t = frasero.decir(momento, vars);
      if (t) decirTexto(t);
      return t;
    },
    decirTexto,
    expresion(nombre) {
      if (nombre === actual) return;
      actual = nombre;
      pintarAvatar(avatar, datos, nombre);
    },
    iniciarTardanza(vars) {
      api.pararTardanza();
      const tick = (espera) => {
        temporizador = setTimeout(() => {
          api.expresion('burlon');
          api.decir('tardar', vars);
          tick(TIEMPOS.entreTardanzas);
        }, espera);
      };
      tick(TIEMPOS.primeraTardanza);
    },
    pararTardanza() {
      clearTimeout(temporizador);
      temporizador = null;
    },
  };
  api.expresion('neutral');
  return api;
}
