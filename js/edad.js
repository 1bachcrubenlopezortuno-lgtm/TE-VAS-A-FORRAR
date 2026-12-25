// Filtro de edad: qué preguntas, personajes y hechos salen según la edad de quien juega. Sin DOM.
import { EDADES } from './config.js';

const RANGO = /^(?:-(?:29|49)|(?:30|50)-|30-49)$/;

/** Rangos admitidos en el campo `edad` de los datos: «-29», «-49», «30-», «50-» y «30-49». */
export function rangoValido(rango) {
  return typeof rango === 'string' && RANGO.test(rango);
}

/** Devuelve la edad elegida si existe; si no, «todas». */
export function edadValida(id) {
  return EDADES.some((e) => e.id === id) ? id : 'todas';
}

/** Lo que no lleva `edad` vale para todo el mundo. */
export function valeParaEdad({ edad }, elegida) {
  if (!edad || elegida === 'todas') return true;
  const [min, max] = edad.split('-');
  const { desde, hasta } = EDADES.find((e) => e.id === elegida);
  return desde >= Number(min) && hasta <= (max ? Number(max) : Infinity);
}

/** `deQuien` saca de cada elemento el que lleva la edad (una afirmación usa la de su pregunta). */
export function filtrarPorEdad(lista, elegida, deQuien = (x) => x) {
  return lista.filter((x) => valeParaEdad(deQuien(x), elegida));
}
