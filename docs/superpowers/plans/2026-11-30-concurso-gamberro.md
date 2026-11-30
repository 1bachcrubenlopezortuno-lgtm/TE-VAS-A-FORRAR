# Concurso gamberro «¿Te Vas a Forrar?» — Plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Juego web estático de preguntas tipo concurso, estilo cómic pop y tono gamberro andaluz, con comodines simulados, amigos con temas fuertes y flojos, tarjeta para compartir y reto con las mismas preguntas.

**Architecture:** HTML + CSS + JavaScript con módulos ES, sin frameworks ni compilación. La lógica pura (azar con semilla, partida, selección, comodines, reto, frases y validación de datos) vive en módulos sin DOM, probados con `node --test`. La interfaz (`js/ui/`) solo lee y llama a esa lógica. Los datos (preguntas, frases y personajes) están en JSON editables a mano y se cargan con `fetch`.

**Tech Stack:** HTML5, CSS3, JavaScript ES2022 (módulos ES), Canvas 2D, Web Audio API, Web Share API, `localStorage`. Node 22 solo para los tests (`node --test`), sin dependencias npm. Servidor local de desarrollo: `python -m http.server`.

**Spec:** `docs/superpowers/specs/2026-11-30-concurso-gamberro-design.md`

## Global Constraints

- Sin frameworks, sin compilación y sin dependencias npm en el juego publicado. Debe funcionar servido como archivos estáticos (GitHub Pages o Netlify).
- Nada de nombre, logotipo, música ni estética del programa de televisión real. Nombre provisional: «¿Te Vas a Forrar?».
- Las cuatro respuestas de cada pregunta son siempre serias y creíbles. Nada de respuestas de broma.
- Preguntas y respuestas en castellano neutro. Presentador y amigos en andaluz coloquial.
- Pullas sobre lo que el jugador hace en el juego, nunca sobre quién es. Contenido apto para público joven.
- Nada de preguntas con datos que caducan.
- Solo se guarda en `localStorage`: apodo, mejor resultado, ids de preguntas vistas recientemente y silencio. Ningún dato sale del navegador.
- Escalera (€): 100, 200, 300, 500, 1.000, 2.000, 4.000, 8.000, 16.000, 32.000, 64.000, 125.000, 250.000, 500.000, 1.000.000. Puntos seguros: preguntas 5 y 10. Viven en `js/config.js`.
- Sin límite de tiempo. Primera frase de «tardar» a los 15 s y después cada 15 s.
- Cada comodín, una vez por partida.
- En la versión publicada solo salen los amigos con `"activo": true`. Si no queda ninguno activo, se usa el reparto provisional.
- Respetar `prefers-reduced-motion`. Botón de silencio siempre visible.
- Temas (ids): `historia`, `geografia`, `ciencia`, `matematicas`, `lengua`, `arte`, `musica`, `cine`, `videojuegos`, `futbol`, `deportes`, `internet`, `comida`, `tele`, `bar`.

## Review Focus

1. **Enlace de reto con preguntas que ya no existen en el banco** (borradas o con id mal copiado): se avisa al jugador («Este reto ya no vale, quillo») y empieza una partida normal, sin romperse. → test en Task 5.
2. **Apodo con acentos, ñ, emojis o muy largo:** se recorta a 20 caracteres y el enlace de reto lo conserva exacto. → tests en Task 5.
3. **`localStorage` no disponible o lleno** (modo privado, cuota): el juego funciona igual, sin guardar nada. → test en Task 8.
4. **Banco sin preguntas no vistas en un nivel, o un nivel con un solo tema:** la selección relaja las restricciones y siempre devuelve 15 preguntas, una por nivel. → test en Task 3.
5. **Doble clic o clic durante la revelación:** solo cuenta la primera respuesta. `responder` sobre una partida que no está en estado `jugando` o que espera revelación no cambia nada. → test en Task 2.

---

## Estructura de archivos

```
index.html
css/estilos.css                 estilo cómic pop, variables de color, animaciones
js/config.js                    PREMIOS, SEGUROS, TIEMPOS, TEMAS, NOMBRES_TEMA
js/aleatorio.js                 crearRng, barajar, elegir, semillaNueva
js/partida.js                   estado y reglas de una partida
js/seleccion.js                 elegir las 15 preguntas
js/comodines.js                 50:50, público y llamada
js/reto.js                      codificar y decodificar el enlace de reto
js/frases.js                    elegir frases sin repetir y rellenar plantillas
js/personajes.js                amigos activos y repartos
js/validar.js                   validar los datos (usado por tests y en el arranque)
js/almacen.js                   envoltorio seguro de localStorage
js/sonido.js                    efectos y música con Web Audio
js/tarjeta.js                   dibuja la tarjeta de resultado en Canvas
js/ui/pantallas.js              mostrar y ocultar pantallas
js/ui/presentador.js            personaje + bocadillo + temporizador de «tardar»
js/ui/juego.js                  pantalla de pregunta y escalera
js/ui/vinetas.js                viñetas de llamada y público
js/ui/final.js                  pantalla final, compartir y reto
js/ui/avatares.js               personajes provisionales en SVG
js/main.js                      arranque: carga datos, lee el reto, conecta pantallas
datos/preguntas.json
datos/frases.json
datos/personajes.json
personajes/                     PNG del autor (vacío al principio)
tests/*.test.js
package.json                    {"type":"module","scripts":{"test":"node --test tests/"}}
.claude/launch.json             servidor local para previsualizar
README.md                       cómo editar los datos y cómo publicar
```

## Formatos de datos (los usan varias tareas)

```jsonc
// datos/preguntas.json — array
{ "id": "geo001", "tema": "geografia", "nivel": 1,
  "pregunta": "¿Cuál es el río más largo de España?",
  "respuestas": ["Tajo", "Ebro", "Guadalquivir", "Duero"],
  "correcta": 0,
  "curiosidad": "Nace en la sierra de Albarracín y desemboca en Lisboa." }   // curiosidad opcional
// id: prefijo de 3 letras por tema + número de 3 cifras, único y fijo para siempre.

// datos/frases.json — objeto momento → array de strings
{ "inicioPartida": [...], "preguntaFacil": [...], "preguntaMedia": [...], "preguntaDificil": [...],
  "tardar": [...], "cincuenta": [...], "llamada": [...], "publico": [...],
  "acierto": [...], "fallo": [...], "plantarse": [...], "ultima": [...], "victoria": [...],
  "finalMalo": [...], "finalBueno": [...] }
// Plantillas permitidas: {apodo}, {premio}

// datos/personajes.json
{ "presentador": { "nombre": "El Presentador", "imagenes": { "neutral": "personajes/presentador-neutral.png", ... } },
  "amigos": [ { "id": "curro", "nombre": "Curro", "activo": true, "provisional": true,
                "imagen": "personajes/curro.png",
                "temas": { "futbol": "domina", "videojuegos": "defiende" },   // tema ausente = "niidea"
                "frases": { "seguro": ["Quillo, es la {letra}, fijo."], "dudando": [...], "sinidea": [...] } } ] }
// Si una imagen no existe, la UI usa el avatar SVG provisional.
```

---

### Task 1: Base del proyecto, configuración y azar con semilla

**Files:**
- Create: `package.json`, `.gitignore` (`.superpowers/`, `node_modules/`), `.claude/launch.json`, `js/config.js`, `js/aleatorio.js`
- Test: `tests/aleatorio.test.js`

**Interfaces:**
- Produces:
  - `config.js`: `PREMIOS: number[15]`, `SEGUROS: number[]` (`[5, 10]`, número de pregunta), `TIEMPOS = { primeraTardanza: 15000, entreTardanzas: 15000, suspense: 1800 }`, `TEMAS: string[]` (los 15 ids), `NOMBRES_TEMA: Record<string,string>` («Historia», «Geografía», «Ciencia y naturaleza», «Matemáticas», «Lengua y literatura», «Arte», «Música», «Cine y series», «Videojuegos», «Fútbol», «Otros deportes», «Internet y redes», «Comida», «Tele y famosos», «Cultura general de bar»).
  - `aleatorio.js`: `crearRng(semilla: number) => () => number` en [0,1) (mulberry32); `barajar<T>(arr: T[], rng) => T[]` (copia, Fisher-Yates); `elegir<T>(arr: T[], rng) => T`; `semillaNueva() => number` (entero de 32 bits sin signo a partir de `crypto.getRandomValues`).

- [ ] **Step 1:** `git init` en la raíz del proyecto. Crea `package.json`, `.gitignore` y `.claude/launch.json` con una configuración `"juego"`: `runtimeExecutable: "python"`, `runtimeArgs: ["-m","http.server","8080"]`, `port: 8080`.
- [ ] **Step 2: Escribe los tests que fallan** en `tests/aleatorio.test.js`:
  - `misma semilla, misma secuencia`: dos `crearRng(42)` dan los mismos 5 valores.
  - `valores en [0,1)`: 1000 valores de `crearRng(7)` cumplen `0 <= v < 1`.
  - `barajar no muta y conserva elementos`: `barajar([1,2,3,4,5], rng)` ordenado es `[1,2,3,4,5]` y el original queda intacto.
  - `barajar es determinista`: misma semilla, mismo orden.
  - `config`: `PREMIOS.length === 15`, `PREMIOS[14] === 1000000`, `SEGUROS` es `[5,10]` y `TEMAS.length === 15`.
- [ ] **Step 3:** `npm test` → FALLA (módulos inexistentes).
- [ ] **Step 4:** Implementa `js/config.js` y `js/aleatorio.js` con los valores de Global Constraints.
- [ ] **Step 5:** `npm test` → PASA.
- [ ] **Step 6:** Commit: `feat: base del proyecto, configuración y azar con semilla`.

### Task 2: Reglas de la partida

**Files:**
- Create: `js/partida.js`
- Test: `tests/partida.test.js`

**Interfaces:**
- Consumes: `PREMIOS`, `SEGUROS` (config); `crearRng`, `barajar` (aleatorio).
- Produces:
  - `crearPartida(preguntas: Pregunta[15], semilla: number) => Partida`. Cada pregunta se copia con las respuestas barajadas (rng de la semilla) y `correcta` reajustada.
  - `Partida = { semilla, preguntas, indice: 0..14, estado: 'jugando'|'revelando'|'fallado'|'plantado'|'ganado', comodines: { cincuenta: bool, llamada: bool, publico: bool } /* true = usado */, eliminadas: number[] /* índices quitados por 50:50 en la pregunta actual */, elegida: number|null }`
  - `elegirRespuesta(p: Partida, i: number) => boolean` → pasa a `'revelando'` y guarda `elegida`. Devuelve `false` y no cambia nada si el estado no es `'jugando'` o si `i` está en `eliminadas`.
  - `revelar(p: Partida) => { correcta: boolean }` → solo en `'revelando'`. Si acierta: en la pregunta 15 pasa a `'ganado'`; si no, `indice++`, `estado='jugando'`, `eliminadas=[]`, `elegida=null`. Si falla: `'fallado'`.
  - `plantarse(p) => boolean` → solo en `'jugando'` y con `indice > 0`. Pasa a `'plantado'`.
  - `aciertos(p) => number` (preguntas acertadas: `indice`, o 15 si `ganado`).
  - `premioFinal(p) => number` → ganado: 1.000.000; plantado: `PREMIOS[aciertos-1]`; fallado: premio del mayor seguro `<= aciertos`, o 0.
  - `premioEnJuego(p) => number` = `PREMIOS[p.indice]`.
  - `preguntaActual(p) => Pregunta`.

- [ ] **Step 1: Tests que fallan** en `tests/partida.test.js` (usa 15 preguntas falsas con `correcta: 0`, y lee la correcta reajustada de `p.preguntas[i].correcta`):
  - `crearPartida conserva la respuesta correcta tras barajar`: el texto en `respuestas[correcta]` coincide con el original.
  - `misma semilla, mismo orden de respuestas`.
  - `acertar avanza`: tras `elegirRespuesta` + `revelar` correctos, `indice === 1` y `estado === 'jugando'`.
  - `ganar`: 15 aciertos → `estado === 'ganado'` y `premioFinal === 1000000`.
  - `fallar en la 3 → 0 €`; `fallar en la 7 → 1000`; `fallar en la 12 → 32000`; `fallar en la 5 → 0` (no había superado la 5).
  - `plantarse tras 7 aciertos → 8000`; `plantarse sin aciertos devuelve false`.
  - **(Review Focus 5)** `doble respuesta ignorada`: un segundo `elegirRespuesta` durante `'revelando'` devuelve `false` y `elegida` no cambia; `elegirRespuesta` en `'fallado'` devuelve `false`.
  - `no se puede elegir una respuesta eliminada`.
- [ ] **Step 2:** `npm test` → FALLA.
- [ ] **Step 3:** Implementa `js/partida.js` con las firmas de arriba.
- [ ] **Step 4:** `npm test` → PASA.
- [ ] **Step 5:** Commit: `feat: reglas de la partida`.

### Task 3: Selección de las 15 preguntas

**Files:**
- Create: `js/seleccion.js`
- Test: `tests/seleccion.test.js`

**Interfaces:**
- Consumes: `elegir`, `barajar` (aleatorio).
- Produces: `seleccionarPreguntas(banco: Pregunta[], rng, vistas: Set<string> = new Set()) => Pregunta[15]`, con una por nivel del 1 al 15 en orden. Para cada nivel, filtra por estas reglas en orden y relaja la última que deje la lista vacía: (a) no vista, (b) tema distinto del de la pregunta anterior. Lanza `Error('Sin preguntas de nivel N')` solo si el nivel no tiene ninguna pregunta.
- Produces: `buscarPorIds(banco, ids: string[]) => Pregunta[] | null` → `null` si falta algún id.

- [ ] **Step 1: Tests que fallan:**
  - `devuelve 15, una por nivel, en orden` con un banco de 3 preguntas por nivel.
  - `no repite tema seguido` cuando hay alternativa (500 semillas, ninguna partida con dos temas iguales seguidos).
  - `evita las vistas` cuando hay alternativa.
  - **(Review Focus 4)** `todas vistas y un solo tema por nivel → sigue devolviendo 15`.
  - `nivel vacío lanza error` con el mensaje exacto.
  - `buscarPorIds respeta el orden` y `devuelve null si falta un id`.
- [ ] **Step 2:** `npm test` → FALLA.
- [ ] **Step 3:** Implementa `js/seleccion.js`.
- [ ] **Step 4:** `npm test` → PASA.
- [ ] **Step 5:** Commit: `feat: selección de preguntas`.

### Task 4: Comodines

**Files:**
- Create: `js/comodines.js`
- Test: `tests/comodines.test.js`

**Interfaces:**
- Consumes: `barajar`, `elegir` (aleatorio).
- Produces:
  - `cincuenta(pregunta, rng) => number[]`: dos índices incorrectos al azar para eliminar.
  - `publico(pregunta, nivel: 1..15, rng, eliminadas: number[] = []) => number[4]`: porcentajes enteros que suman 100, con 0 en las eliminadas. Probabilidad de que la correcta tenga más votos: `pCorrecta = 0.92 - (nivel-1) * (0.47/14)` (0,92 en el nivel 1 y 0,45 en el 15). La ganadora se lleva entre el 40 % y el 70 %; el resto se reparte al azar entre las demás disponibles.
  - `llamada(pregunta, nivel, amigo, rng, eliminadas = []) => { indice: number|null, tono: 'seguro'|'dudando'|'sinidea' }`. `dominio = amigo.temas[pregunta.tema] ?? 'niidea'`. Si `dominio === 'niidea'` y `rng() < 0.5` → `{ indice: null, tono: 'sinidea' }`. Si no: `pAcierto = base * (1 - (nivel-1)/14 * caida)` con `domina: base 0.95, caida 0.25`, `defiende: 0.75, 0.45` y `niidea: 0.35, 0.5`. Acierta → índice correcto; falla → índice incorrecto disponible al azar. Tono: `domina → 'seguro'`, resto → `'dudando'`.

- [ ] **Step 1: Tests que fallan** (estadísticos con 4000 tiradas y semilla fija):
  - `cincuenta nunca quita la correcta` y devuelve 2 índices distintos.
  - `publico suma 100 y da 0 a las eliminadas`.
  - `publico nivel 1: la correcta gana en más del 85 %`; `nivel 15: entre el 35 % y el 55 %`.
  - `llamada domina nivel 1: acierta más del 90 %`; `niidea nivel 15: devuelve null en torno al 50 % (40-60 %)`.
  - `llamada nunca señala una eliminada`.
  - `tema ausente en amigo.temas cuenta como niidea`.
- [ ] **Step 2:** `npm test` → FALLA.
- [ ] **Step 3:** Implementa `js/comodines.js`.
- [ ] **Step 4:** `npm test` → PASA.
- [ ] **Step 5:** Commit: `feat: comodines`.

### Task 5: Enlace de reto

**Files:**
- Create: `js/reto.js`
- Test: `tests/reto.test.js`

**Interfaces:**
- Produces:
  - `Reto = { apodo: string, aciertos: number, estado: 'fallado'|'plantado'|'ganado', semilla: number, ids: string[15] }`
  - `codificarReto(reto: Reto) => string`: JSON compacto `{a,c,e,s,q}` → UTF-8 → base64url sin relleno. Recorta `apodo` a 20 caracteres (por puntos de código, sin partir emojis).
  - `decodificarReto(texto: string) => Reto | null`: `null` ante cualquier error o forma inválida (ids que no son 15 strings, `c` fuera de 0-15, etc.).
  - `enlaceReto(baseUrl: string, reto) => string` = `${baseUrl}#reto=${codificarReto(reto)}`.
  - `leerRetoDeHash(hash: string) => Reto | null`.
  - El enlace va en el fragmento (`#`), que no llega al servidor.

- [ ] **Step 1: Tests que fallan:**
  - `ida y vuelta conserva todo`.
  - **(Review Focus 2)** `apodo «Juanmañá 🐟🐟» sobrevive intacto`; `apodo de 40 caracteres se recorta a 20 sin romper un emoji`.
  - `enlace de 15 ids cabe en menos de 400 caracteres`.
  - `basura, hash vacío o JSON con forma incorrecta → null`.
  - **(Review Focus 1)** `reto válido con ids inexistentes`: `buscarPorIds(banco, reto.ids) === null` (combina con Task 3). La UI de la Task 12 usa ese `null` para avisar y empezar una partida normal.
- [ ] **Step 2:** `npm test` → FALLA.
- [ ] **Step 3:** Implementa `js/reto.js` con `TextEncoder`/`TextDecoder` y `btoa`/`atob` (disponibles en Node 22 y en navegadores).
- [ ] **Step 4:** `npm test` → PASA.
- [ ] **Step 5:** Commit: `feat: enlace de reto`.

### Task 6: Frases, personajes provisionales y validación de datos

**Files:**
- Create: `js/frases.js`, `js/personajes.js`, `js/validar.js`, `datos/frases.json`, `datos/personajes.json`
- Test: `tests/frases.test.js`, `tests/datos.test.js`

**Interfaces:**
- Consumes: `elegir` (aleatorio); `TEMAS` (config).
- Produces:
  - `crearFrasero(frases: Record<string,string[]>, rng) => { decir(momento: string, vars?: Record<string,string>) => string }`: no repite una frase de ese momento hasta agotarlas; sustituye `{apodo}`, `{premio}` y `{letra}`. Momento inexistente o vacío → `''`.
  - `momentoPregunta(nivel) => 'preguntaFacil'|'preguntaMedia'|'preguntaDificil'` (1-5, 6-10, 11-15).
  - `amigosActivos(personajes) => Amigo[]`: los que tienen `activo: true`; si no hay ninguno, los que tienen `provisional: true`.
  - `validarPreguntas(arr) => string[]`, `validarFrases(obj) => string[]` y `validarPersonajes(obj) => string[]`: listas de errores legibles en castellano (vacía = todo bien). Reglas para preguntas: id único con formato `^[a-z]{3}\d{3}$`, `tema` en `TEMAS`, `nivel` entero 1-15, 4 respuestas no vacías y distintas, `correcta` 0-3. Frases: los 15 momentos del formato con al menos 5 frases cada uno, salvo `victoria`, `ultima` y `plantarse` (al menos 3). Personajes: los niveles de tema son `domina`, `defiende` o `niidea`, los temas están en `TEMAS` y cada amigo tiene al menos una frase en `seguro`, `dudando` y `sinidea`.
- Datos:
  - `datos/frases.json`: las frases del presentador de la conversación (sección 6.4 del diseño), ampliadas en el mismo tono hasta los mínimos. La de «¡ME CAGO EN LA…!» **no** entra: el autor decidirá.
  - `datos/personajes.json`: presentador + **4 amigos provisionales inventados** (`provisional: true`, `activo: false`), con nombres andaluces corrientes no ligados a nadie concreto, temas fuertes distintos y frases con `{letra}`. Sin imágenes (la UI usará SVG).

- [ ] **Step 1: Tests que fallan:**
  - `frasero no repite hasta agotar`: con 3 frases, 3 llamadas dan 3 distintas.
  - `frasero sustituye {apodo} y {letra}`.
  - `momentoPregunta(5) === 'preguntaFacil'`, `(6) → 'preguntaMedia'`, `(11) → 'preguntaDificil'`.
  - `amigosActivos sin activos devuelve los provisionales`.
  - `validarPreguntas detecta id repetido, correcta fuera de rango y respuestas repetidas` (un caso por regla, comprobando que hay error).
  - En `tests/datos.test.js`: `datos/frases.json valida sin errores`, `datos/personajes.json valida sin errores` (leídos con `fs`).
- [ ] **Step 2:** `npm test` → FALLA.
- [ ] **Step 3:** Implementa los tres módulos y escribe los dos JSON.
- [ ] **Step 4:** `npm test` → PASA.
- [ ] **Step 5:** Commit: `feat: frases, personajes provisionales y validación`.

### Task 7: Lote inicial de preguntas (150)

**Files:**
- Create: `datos/preguntas.json`
- Modify: `tests/datos.test.js`

- [ ] **Step 1: Añade tests que fallan** en `tests/datos.test.js`: `preguntas.json valida sin errores`; `cada nivel tiene al menos 10 preguntas`; `cada nivel tiene al menos 4 temas distintos`; `la respuesta correcta no cae siempre en la misma posición` (ninguna posición pasa del 40 %).
- [ ] **Step 2:** `npm test` → FALLA.
- [ ] **Step 3:** Escribe 150 preguntas, 10 por nivel, repartidas por los 15 temas, para jóvenes de España. Reglas: una sola respuesta correcta indiscutible; las tres incorrectas, creíbles; nada que caduque; datos de actualidad solo si son hechos cerrados; algunas preguntas curiosas o graciosas, pero con respuestas serias. Nivel 1-5: lo sabe casi todo el mundo; 6-10: cultura general media; 11-15: difícil de verdad. Añade `curiosidad` a la mayoría.
- [ ] **Step 4: Verificación de contenido:** relee cada pregunta y descarta o reescribe cualquiera de la que no estés seguro al 100 % o con más de una respuesta defendible.
- [ ] **Step 5:** `npm test` → PASA.
- [ ] **Step 6:** Commit: `feat: lote inicial de 150 preguntas`.

### Task 8: Almacén local seguro

**Files:**
- Create: `js/almacen.js`
- Test: `tests/almacen.test.js`

**Interfaces:**
- Produces: `crearAlmacen(storage = globalThis.localStorage) => { leerApodo(): string, guardarApodo(s), leerMejor(): { aciertos, premio } | null, guardarSiMejor({ aciertos, premio }): boolean, leerVistas(): Set<string>, anotarVistas(ids: string[]): void /* conserva las últimas 300 */, leerSilencio(): boolean, guardarSilencio(b) }`. Prefijo de claves: `tvaf:`. Todas las operaciones van envueltas en try/catch: si fallan, devuelven valores por defecto y no lanzan.

- [ ] **Step 1: Tests que fallan** (con un `storage` falso en memoria):
  - `guarda y lee el apodo`; `guardarSiMejor solo sobrescribe si hay más premio`; `anotarVistas conserva las últimas 300`.
  - **(Review Focus 3)** `storage que lanza en getItem y setItem` (y también `storage` `undefined`): ninguna función lanza; `leerApodo() === ''`, `leerVistas().size === 0`.
- [ ] **Step 2:** `npm test` → FALLA.
- [ ] **Step 3:** Implementa `js/almacen.js`.
- [ ] **Step 4:** `npm test` → PASA.
- [ ] **Step 5:** Commit: `feat: almacén local seguro`.

### Task 9: Interfaz — inicio y pantalla de pregunta jugables

**Files:**
- Create: `index.html`, `css/estilos.css`, `js/main.js`, `js/ui/pantallas.js`, `js/ui/juego.js`, `js/ui/presentador.js`, `js/ui/avatares.js`

**Interfaces:**
- Consumes: todo lo anterior.
- Produces:
  - `ui/avatares.js`: `avatarSvg(id: string, expresion: string) => string` (SVG en línea estilo cómic; color de pelo y ropa derivado del id).
  - `ui/presentador.js`: `crearPresentador(contenedor, personajes, frasero) => { decir(momento, vars?), expresion(nombre), iniciarTardanza(), pararTardanza() }`. Usa la PNG si carga y, si no, `avatarSvg`. La tardanza dice una frase de `tardar` a los `TIEMPOS.primeraTardanza` y después cada `TIEMPOS.entreTardanzas`.
  - `ui/pantallas.js`: `mostrar(id: 'inicio'|'juego'|'final')`.
  - `ui/juego.js`: `iniciarJuego(partida, deps) => void` y avisa del final con `deps.alTerminar(partida)`.

- [ ] **Step 1:** `index.html` con las tres secciones (`#inicio`, `#juego`, `#final`), `<html lang="es">`, viewport móvil, `<script type="module" src="js/main.js">`.
- [ ] **Step 2:** `css/estilos.css` siguiendo la maqueta B (`.superpowers/brainstorm/*/content/estilo-visual.html`): fondo amarillo `#ffd83d` con trama de puntos, bordes negros de 3 px, sombras duras `4px 4px 0 #111`, rojo `#ff3b3b`, azul `#2f6bff`, blanco. Tipografía de título gruesa (Bangers o similar con licencia libre, alojada en el proyecto) y cuerpo legible. Botones de respuesta de al menos 48 px de alto. Diseño de una columna en móvil y escalera lateral en pantallas de 900 px o más. Contraste AA en todos los textos.
- [ ] **Step 3:** Pantalla de inicio: logo inclinado, presentador con `inicioPartida`, campo de apodo (máx. 20 caracteres, recordado), mejor resultado y botón «¡A jugar!».
- [ ] **Step 4:** Pantalla de pregunta: cabecera con número y premio en juego, escalera (desplegable en móvil, seguros resaltados), los tres botones de comodín (sin función aún, Task 10), presentador con bocadillo, pregunta, 4 respuestas A-D y botón «Me planto». Flujo: clic → respuesta marcada → `TIEMPOS.suspense` → verde o rojo → frase de `acierto` o `fallo` y, si la pregunta la tiene, la `curiosidad` en una cajita de «¿Sabías que…?» → botón «Siguiente» o pantalla final. En la pregunta 15 se usa la frase de `ultima`. Expresiones del presentador: `neutral` al plantear la pregunta, `burlon` al tardar o usar un comodín, `contento` al acertar, `sorprendido` al fallar y `nomelocreo` al ganar o al fallar en la 14 o la 15.
- [ ] **Step 5:** `main.js`: carga los 3 JSON con `fetch` y los valida (si hay errores, los muestra en la consola y en pantalla). Crea la partida con `seleccionarPreguntas(banco, rng, almacen.leerVistas())`, anota las vistas y guarda el mejor resultado.
- [ ] **Step 6: Verificación en el navegador:** `preview_start` con `"juego"` y juega una partida entera en móvil (375×812) y en escritorio: acertar, fallar en la 7 (te llevas 1.000 €), plantarse y doble clic rápido en una respuesta (solo cuenta una). Sin errores en la consola.
- [ ] **Step 7:** Commit: `feat: interfaz de inicio y pregunta`.

### Task 10: Interfaz — comodines y viñetas

**Files:**
- Create: `js/ui/vinetas.js`
- Modify: `js/ui/juego.js`, `css/estilos.css`

**Interfaces:**
- Consumes: `cincuenta`, `publico`, `llamada` (Task 4); `amigosActivos` (Task 6).
- Produces: `abrirLlamada(amigos, alElegir: (amigo) => void)`, `mostrarRespuestaLlamada(amigo, { indice, tono }, frasero)`, `abrirPublico(porcentajes: number[4])`, `cerrarVineta()`.

- [ ] **Step 1:** 50:50: tacha las dos respuestas (deshabilitadas y con un aspa de cómic), anota `eliminadas` y el presentador dice `cincuenta`.
- [ ] **Step 2:** Llamada: viñeta emergente con la lista de amigos (avatar, nombre y temas que domina con `NOMBRES_TEMA`). Al elegir, viñeta de llamada con el avatar en la expresión del tono y su frase (`{letra}` = A-D, o la frase de `sinidea`).
- [ ] **Step 3:** Público: viñeta con caras y barras animadas con los porcentajes.
- [ ] **Step 4:** Cada comodín queda tachado al usarse. Teclado: Esc cierra la viñeta y el foco vuelve al botón del comodín.
- [ ] **Step 5: Verificación en el navegador:** usa los tres comodines en una partida, incluido 50:50 seguido de público (solo reparte entre 2) y llamada a un amigo en un tema de «ni idea». Sin errores en la consola.
- [ ] **Step 6:** Commit: `feat: comodines en la interfaz`.

### Task 11: Sonido y animaciones

**Files:**
- Create: `js/sonido.js`
- Modify: `js/ui/juego.js`, `css/estilos.css`, `index.html`

**Interfaces:**
- Produces: `crearSonido(almacen) => { efecto(nombre: 'clic'|'acierto'|'fallo'|'comodin'|'suspense'), musica(on: boolean), silenciar(b: boolean), silenciado(): boolean }`. Todo generado con Web Audio (osciladores y envolventes). El contexto de audio se crea con el primer gesto del usuario.

- [ ] **Step 1:** Efectos originales y una música de tensión corta en bucle, generados con código. Nada que recuerde a la sintonía del programa real.
- [ ] **Step 2:** Botón 🔇/🔊 siempre visible, recordado con `almacen`.
- [ ] **Step 3:** Onomatopeyas a pantalla completa («¡ZAS!», «¡OLÉ!» y «¡ARSA!» al acertar; «¡BOING!» y «¡CATAPLÁN!» al fallar) y temblor al fallar. Con `prefers-reduced-motion: reduce`, sin temblor y con la onomatopeya fija.
- [ ] **Step 4: Verificación en el navegador:** suena tras el primer clic, el silencio se mantiene al recargar y con movimiento reducido no hay temblor.
- [ ] **Step 5:** Commit: `feat: sonido y animaciones`.

### Task 12: Pantalla final, tarjeta para compartir y reto

**Files:**
- Create: `js/tarjeta.js`, `js/ui/final.js`
- Modify: `js/main.js`, `js/ui/pantallas.js`

**Interfaces:**
- Consumes: `premioFinal`, `aciertos` (Task 2); `enlaceReto`, `leerRetoDeHash` (Task 5); `buscarPorIds` (Task 3).
- Produces: `dibujarTarjeta(canvas, { apodo, aciertos, premio, frase, estado }) => Promise<Blob>` (1080×1080 PNG, estilo cómic); `mostrarFinal(partida, { reto, apodo, frasero, almacen })`.

- [ ] **Step 1:** Pantalla final: resultado grande («Te has quedado en la 9: 16.000 €»), frase del presentador (`finalBueno` si hay 10 aciertos o más, `finalMalo` si no, `victoria` si gana) y botones «Compartir», «Retar a un amigo» y «Jugar otra».
- [ ] **Step 2:** Compartir: `navigator.share({ files: [png], text })` si `navigator.canShare` lo admite; si no, descarga la PNG y copia el texto al portapapeles con un aviso «¡Copiado!».
- [ ] **Step 3:** Retar: `navigator.share({ text, url: enlaceReto(...) })` o copia el enlace. Texto de ejemplo: «Me he quedado en la 9 (16.000 €) en ¿Te Vas a Forrar? ¿A que no me ganas, quillo?».
- [ ] **Step 4:** Al arrancar con `#reto=`: si `leerRetoDeHash` da un reto y `buscarPorIds` encuentra las 15, el inicio muestra «{apodo} te reta: llegó a la {n} ({premio}). ¿Le ganas?» y la partida usa esas preguntas y esa semilla. Si el reto no vale (Review Focus 1): aviso «Este reto ya no vale, quillo. ¡Juega una normal!» y partida normal. Al terminar un reto, la pantalla final compara los resultados («¡Has llegado más lejos que {apodo}, toma!», empate o derrota).
- [ ] **Step 5: Verificación en el navegador:** juega, genera el enlace de reto, ábrelo en otra pestaña y comprueba que salen las mismas 15 preguntas en el mismo orden y con las mismas respuestas; prueba también la comparación final, un enlace corrupto y la tarjeta descargada (que se lea bien).
- [ ] **Step 6:** Commit: `feat: pantalla final, compartir y reto`.

### Task 13: README y publicación

**Files:**
- Create: `README.md`

- [ ] **Step 1:** README en castellano: cómo jugar en local (`python -m http.server 8080`), cómo pasar los tests (`npm test`), cómo añadir preguntas (formato e ids), cómo editar frases y amigos (`activo`, temas, `{letra}`), dónde poner las PNG y con qué nombres, y el prompt de personajes del anexo del diseño.
- [ ] **Step 2:** Sección de publicación paso a paso en GitHub Pages (subir el repositorio y activar Pages desde la rama `main`, carpeta raíz). La publicación la hace el autor.
- [ ] **Step 3:** `npm test` → PASA. Commit: `docs: README`.

### Task 14: Completar el banco hasta 750 preguntas

**Files:**
- Modify: `datos/preguntas.json`, `tests/datos.test.js`

Se repite por tandas de 3 temas (5 tandas, unas 120 preguntas cada una) hasta llegar a 50 por nivel.

- [ ] **Step 1:** Sube el umbral del test `cada nivel tiene al menos N preguntas` a la meta de la tanda (18, 26, 34, 42 y 50).
- [ ] **Step 2:** `npm test` → FALLA.
- [ ] **Step 3:** Escribe la tanda con las mismas reglas de la Task 7, con ids nuevos y sin tocar los existentes.
- [ ] **Step 4:** Verificación de contenido como en la Task 7, Step 4, más una búsqueda de duplicados (misma pregunta con otras palabras).
- [ ] **Step 5:** `npm test` → PASA. Commit: `feat: preguntas tanda N`.
