// Reglas del concurso. Cámbialas aquí sin tocar la lógica.

/** Premio de cada pregunta (1.ª a 15.ª), en euros. */
export const PREMIOS = [100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 250000, 500000, 1000000];

/** Números de pregunta que son punto seguro. */
export const SEGUROS = [5, 10];

/** Tramos de dificultad: la partida coge POR_TRAMO preguntas de cada uno, en este orden. */
export const TRAMOS = [
  { nombre: 'fáciles', desde: 1, hasta: 5 },
  { nombre: 'medias', desde: 6, hasta: 10 },
  { nombre: 'difíciles', desde: 11, hasta: 15 },
];
export const POR_TRAMO = 5;

/** Modo supervivencia: vidas, preguntas antes de subir de nivel y nivel desde el que ya salen todas mezcladas. */
export const SUPERVIVENCIA = { vidas: 3, porNivel: 2, tope: 13 };

/** Modo por temas: cuántas preguntas salen de cada tramo (fáciles, medias y difíciles). */
export const REPARTO_TEMA = [4, 3, 3];

/**
 * Modo «¿Verdad o trola?»: afirmaciones por tramo, puntos por acierto, tope del multiplicador por racha,
 * tiempo para contestar y pausas antes de pasar a la siguiente (en milisegundos).
 */
export const TROLA = {
  reparto: [7, 7, 6],
  puntos: 100,
  maxMultiplicador: 5,
  tiempo: { minimo: 7000, maximo: 11000, letrasMinimo: 50, porLetra: 50 },
  pausas: { acierto: 1300, conCorreccion: 2200, fallo: 3200 },
};

/**
 * Modo «¿Quién soy?»: personajes de cada nivel (muy famosos, conocidos y difíciles) y puntos por acertar
 * con 1, 2, 3, 4 o 5 pistas.
 */
export const QUIEN = { reparto: [4, 4, 2], puntos: [500, 400, 300, 200, 100] };

/**
 * Modo «¿Qué fue antes?»: vidas, rondas y etapas. En cada etapa (`hasta` esa ronda) salen hechos de nivel
 * `nivel` o menos separados entre `min` y `max` años. Las fechas aproximadas piden `minimoAprox` años.
 */
export const ANTES = {
  vidas: 3,
  maxRondas: 40,
  minimo: 3,
  minimoAprox: 150,
  etapas: [
    { hasta: 4, nivel: 1, min: 150, max: Infinity },
    { hasta: 9, nivel: 2, min: 50, max: 400 },
    { hasta: 15, nivel: 3, min: 15, max: 100 },
    { hasta: Infinity, nivel: 3, min: 3, max: 30 },
  ],
};

/**
 * Duelo 1 contra 1. `rondas`: cuántas se juegan si se elige un solo modo (la mezcla lleva una de cada).
 * Todos los modos dan como mucho 600 puntos por turno, para que ninguno pese más que otro.
 * `niveles`: de qué nivel es cada pregunta; `reparto`: afirmaciones de cada tramo; `rondasAntes`: con qué etapa
 * de ANTES se saca cada pareja; `fin`: un fallo acaba el turno.
 */
export const DUELO = {
  rondas: 3,
  temas: 3,
  modos: {
    clasico: { nombre: 'Clásico', icono: '💰', niveles: [[1, 5], [6, 10], [11, 15]], puntos: [100, 200, 300], reglas: '3 preguntas: 100, 200 y 300 puntos.' },
    supervivencia: { nombre: 'Supervivencia', icono: '❤️', niveles: [[1, 2], [3, 4], [5, 7], [8, 10], [11, 12], [13, 15]], puntos: [100, 100, 100, 100, 100, 100], fin: true, reglas: 'Hasta 6 preguntas, cada vez más difíciles, a 100 puntos. Al primer fallo se acaba tu turno.' },
    temas: { nombre: 'Por temas', icono: '🎯', niveles: [[1, 5], [6, 10], [11, 15]], puntos: [100, 200, 300], reglas: '3 preguntas del tema que te ha tocado: 100, 200 y 300 puntos.' },
    trola: { nombre: '¿Verdad o trola?', icono: '🤥', reparto: [2, 2, 2], puntos: [100, 100, 100, 100, 100, 100], reglas: '6 afirmaciones contra el reloj, a 100 puntos cada una.' },
    quien: { nombre: '¿Quién soy?', icono: '🕵️', niveles: [1, 2], puntos: [300, 240, 180, 120, 60], reglas: '2 personajes. Con una pista ganas 300 puntos; con las cinco, 60. Solo hay un intento.' },
    antes: { nombre: '¿Qué fue antes?', icono: '📅', rondasAntes: [1, 5, 10], puntos: [100, 200, 300], reglas: '3 parejas de hechos: 100, 200 y 300 puntos. Toca el que pasó primero.' },
  },
  desempate: { nombre: 'Muerte súbita', icono: '⚡', niveles: [[6, 10]], puntos: [1], reglas: 'Una pregunta para cada uno. Si uno acierta y el otro falla, se acabó.' },
};

/**
 * Edades que se pueden elegir al empezar. En los datos, el campo opcional `edad` limita a quién le sale algo:
 * «-49» (hasta 49 años), «30-» (desde 30), «30-49»… Sin ese campo, sale a todo el mundo.
 */
export const EDADES = [
  { id: 'todas', nombre: 'Todas' },
  { id: 'joven', nombre: 'Menos de 30', desde: 0, hasta: 29 },
  { id: 'media', nombre: 'De 30 a 49', desde: 30, hasta: 49 },
  { id: 'mayor', nombre: '50 o más', desde: 50, hasta: Infinity },
];

/** Tiempos en milisegundos. */
export const TIEMPOS = { primeraTardanza: 15000, entreTardanzas: 15000, suspense: 1800 };

/** Identificadores de tema (los usan preguntas y personajes). */
export const TEMAS = ['historia', 'geografia', 'ciencia', 'matematicas', 'lengua', 'arte', 'musica', 'cine',
  'videojuegos', 'futbol', 'deportes', 'internet', 'comida', 'tele', 'bar', 'motor', 'moda', 'animales', 'refranes'];

export const NOMBRES_TEMA = {
  historia: 'Historia',
  geografia: 'Geografía',
  ciencia: 'Ciencia y naturaleza',
  matematicas: 'Matemáticas',
  lengua: 'Lengua y literatura',
  arte: 'Arte',
  musica: 'Música',
  cine: 'Cine y series',
  videojuegos: 'Videojuegos',
  futbol: 'Fútbol',
  deportes: 'Otros deportes',
  internet: 'Internet y redes',
  comida: 'Comida',
  tele: 'Tele y famosos',
  bar: 'Cultura general de bar',
  motor: 'Motor',
  moda: 'Moda',
  animales: 'Animales',
  refranes: 'Refranes y dichos',
};

export const ICONOS_TEMA = {
  historia: '🏛️', geografia: '🌍', ciencia: '🔬', matematicas: '🧮', lengua: '📚', arte: '🎨', musica: '🎵', cine: '🎬',
  videojuegos: '🎮', futbol: '⚽', deportes: '🎾', internet: '📱', comida: '🥘', tele: '📺', bar: '🍻',
  motor: '🚗', moda: '👗', animales: '🐾', refranes: '💬',
};
