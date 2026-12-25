# ¿Te Vas a Forrar?

Concurso de preguntas gamberro para jugar desde el móvil o el ordenador: siete modos, cuatro comodines, un presentador que se mete contigo y retos para picar a tus colegas con las mismas preguntas.

Es una web estática (HTML, CSS y JavaScript sin frameworks): no necesita servidor propio ni base de datos.

## Modos

- **Clásico:** 15 preguntas con premios hasta el millón. Un fallo acaba la partida. Es el único modo que se puede mandar como reto.
- **Supervivencia:** 3 vidas y preguntas cada vez más difíciles hasta perderlas todas. Guarda el récord de aciertos.
- **Por temas:** 10 preguntas de un solo tema, de fácil a difícil. Fallar no acaba la partida. Guarda un récord por tema.
- **¿Verdad o trola?:** 20 afirmaciones contra el reloj, mitad verdad y mitad mentira. Cada acierto seguido vale más, hasta x5. Guarda el récord de puntos. En ordenador se puede jugar con las teclas V y T.
- **¿Quién soy?:** 10 personajes con 5 pistas cada uno, de difícil a fácil. El nombre se escribe a mano y debajo salen hasta 5 posibles respuestas; vale con el apellido y no importan las tildes. Solo hay un intento, pero un nombre que no existe o que no queda claro no lo gasta. Con una pista se ganan 500 puntos; con las cinco, 100. Guarda el récord de puntos. Teclas: flechas para moverse por la lista e Intro para responder.
- **¿Qué fue antes?:** dos hechos históricos y hay que decir cuál pasó primero. Los acertados van a la línea del tiempo y cada vez están más juntos. 3 vidas y 40 rondas como mucho. Guarda el récord de aciertos. Teclas: 1 y 2.
- **Duelo 1 contra 1:** dos jugadores en el mismo dispositivo, por turnos. Cada uno pone su nombre y su edad, y le salen cosas de la suya. Se juega una mezcla (una ronda de cada uno de los seis modos) o tres rondas de un solo modo. Cada turno da 600 puntos como mucho en cualquier modo; en «Por temas», el tema lo elige el rival. Si hay empate, muerte súbita. No guarda récords.

Las vidas, el ritmo de subida y el reparto de dificultad se cambian en `js/config.js`. Los récords se guardan en el navegador de cada jugador.

## Jugar en local

Hace falta un servidor sencillo, porque el navegador no deja cargar los datos abriendo el `index.html` con doble clic. Desde la carpeta del proyecto:

```powershell
python -m http.server 8080
```

Y abre <http://localhost:8080>.

## Pasar los tests

Con Node 20 o superior:

```powershell
npm test
```

Los tests comprueban la lógica del juego y que los datos (preguntas, frases y personajes) están bien escritos. **Pásalos siempre después de editar los JSON.**

## Añadir o cambiar preguntas

Están en `datos/preguntas.json`. Cada pregunta tiene esta forma:

```json
{
  "id": "geo051",
  "tema": "geografia",
  "nivel": 7,
  "pregunta": "¿Cuál es el río más largo del mundo?",
  "respuestas": ["Nilo", "Amazonas", "Yangtsé", "Misisipi"],
  "correcta": 0,
  "curiosidad": "Opcional: una frase que sale después de responder."
}
```

- `id`: 3 letras del tema y 3 cifras (`his`, `geo`, `cie`, `mat`, `len`, `art`, `mus`, `cin`, `vid`, `fut`, `dep`, `int`, `com`, `tel`, `bar`, `mot`, `mod`, `ani`, `ref`). No se puede repetir, y **no cambies los ids existentes**: los enlaces de reto ya enviados los usan.
- `tema`: uno de `historia`, `geografia`, `ciencia`, `matematicas`, `lengua`, `arte`, `musica`, `cine`, `videojuegos`, `futbol`, `deportes`, `internet`, `comida`, `tele`, `bar`, `motor`, `moda`, `animales`, `refranes` (el «bar» es cultura general de barra).
- `nivel`: de 1 (regalada) a 15 (para nota).
- `correcta`: la posición de la buena dentro de `respuestas` (0, 1, 2 o 3). Da igual dónde la pongas: el juego baraja las respuestas.

### Afirmaciones de «¿Verdad o trola?»

Están en `datos/afirmaciones.json`, una por línea, y cada una sale de una pregunta: `{"id": "geo001", "t": "La capital de España es {}"}`. El hueco `{}` se rellena con la respuesta buena o con una mala. Si las respuestas no encajan tal cual en la frase, se ponen las 4 adaptadas en `r`, en el mismo orden que en la pregunta. **Si cambias las respuestas de una pregunta, revisa también su afirmación.** No todas las preguntas necesitan una.

## Personajes de «¿Quién soy?»

Están en `datos/personajes-quien.json`: `{"id": "ciencia-01", "grupo": "ciencia", "nivel": 1, "nombre": "…", "pistas": [5 pistas, de difícil a fácil]}`. Como la respuesta se escribe a mano, entre las cinco pistas tiene que quedar claro quién es, sin que valgan para nadie más. Las pistas van en primera persona, sin punto final y sin decir el nombre.

## Hechos de «¿Qué fue antes?»

Están en `datos/hechos.json`, uno por línea: `{"id": "he001", "y": 1492, "n": 1, "t": "Colón llega a América"}`. `y` es el año (negativo si es antes de Cristo), `n` la dificultad (1 a 3) y `aprox: true` marca las fechas aproximadas. El texto no puede llevar el año.

## Filtro de edad

Al empezar se elige edad (todas, menos de 30, de 30 a 49, 50 o más) y vale para todos los modos. Las preguntas, los personajes y los hechos pueden llevar al final un campo `"edad"` que limita a quién le salen: `"-49"` (a los de 50 o más no), `"30-"` (a los de menos de 30 no), `"30-49"`, `"50-"` o `"-29"`. Sin ese campo salen a todo el mundo. Las afirmaciones de «¿Verdad o trola?» usan la edad de su pregunta. Los retos llevan las mismas preguntas para los dos, sin filtro.

### Meter muchas preguntas de golpe

Para meter muchas de golpe puedes escribirlas en un `.txt`, una por línea:

```
nivel|tema|pregunta|CORRECTA|mala1|mala2|mala3|curiosidad
```

y añadirlas con:

```powershell
python herramientas/generar_preguntas.py mis-preguntas.txt datos/preguntas.json 1234
```

## Frases del presentador

Están en `datos/frases.json`, agrupadas por momento (`acierto`, `fallo`, `tardar`, `plantarse`…). Puedes usar estos huecos:

- `{apodo}`: el nombre del concursante.
- `{premio}`: el premio en juego (o el que se lleva al plantarse).

Cada momento necesita al menos 5 frases (3 en `plantarse`, `ultima` y `victoria`). El juego no repite una frase hasta haber dicho todas las de ese momento.

## Amigos de la llamada

Están en `datos/personajes.json`, dentro de `amigos`:

- `activo`: solo salen en el juego los que tengan `true`. Pon `false` a quien no haya dado permiso para salir.
- `temas`: para cada tema, `domina` (casi siempre acierta), `defiende` (acierta bastante) o `niidea` (a veces ni contesta). Los temas que no pongas cuentan como `niidea`.
- `frases`: lo que dice según cómo vaya: `seguro`, `dudando` y `sinidea`. En las dos primeras usa `{letra}` para la respuesta que da (por ejemplo «Es la {letra}, fijo»).

Si ningún amigo está activo, salen unos personajes provisionales dibujados.

## Imágenes de los personajes

Van en la carpeta `personajes/`, en WebP, con el nombre `<id>-<expresión>.webp`:

- Presentador: `omar-neutral`, `omar-burlon`, `omar-sorprendido`, `omar-contento`, `omar-nomelocreo`.
- Cada amigo: `<id>-seguro`, `<id>-dudando`, `<id>-sinidea`, `<id>-contento`, `<id>-sorprendido`.

Si falta una imagen, el juego usa otra expresión del mismo personaje o un dibujo provisional.

Para recortar las hojas de expresiones originales (PNG en la carpeta `imagenes/`, que no se sube al repositorio):

```powershell
python herramientas/recortar_personajes.py
```

### Prompt para generar personajes

Una hoja de expresiones por personaje, con fondo blanco liso:

> Character expression sheet, comic pop art style, bold thick black outlines, flat vibrant colors, halftone dot shading, retro 60s comic book look. Same character shown 5 times in a grid, upper body only, facing slightly toward the viewer, consistent face, hair and clothes in every pose. Plain white background, no text, no speech bubbles. Character: [DESCRIPCIÓN]. Expressions: 1) neutral friendly smile, 2) mocking smirk with one eyebrow raised, 3) shocked with mouth wide open, 4) laughing out loud, 5) facepalm in disbelief.

Para los amigos, las expresiones son: 1) confident thumbs up, 2) doubtful scratching head, 3) clueless shrugging.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub (puede ser público o privado con un plan que permita Pages).
2. Sube el proyecto a la rama `main`:

   ```powershell
   git remote add origin https://github.com/TU_USUARIO/TU_REPO.git
   ```

   ```powershell
   git push -u origin main
   ```

3. En el repositorio, ve a **Settings → Pages**.
4. En **Build and deployment**, elige **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Guarda.
5. En un par de minutos tendrás el juego en `https://TU_USUARIO.github.io/TU_REPO/`. Ese es el enlace para tus amigos.

Antes de publicar, ten en cuenta que todo lo que esté en el repositorio será público: revisa las imágenes y que todos los amigos con `activo: true` estén de acuerdo en salir.

Los enlaces de reto llevan las preguntas en la parte de la dirección que va detrás de `#`, así que funcionan sin servidor.
