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
  'videojuegos', 'futbol', 'deportes', 'internet', 'comida', 'tele', 'bar'];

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
};

export const ICONOS_TEMA = {
  historia: '🏛️', geografia: '🌍', ciencia: '🔬', matematicas: '🧮', lengua: '📚', arte: '🎨', musica: '🎵', cine: '🎬',
  videojuegos: '🎮', futbol: '⚽', deportes: '🎾', internet: '📱', comida: '🥘', tele: '📺', bar: '🍻',
};
