# Diseño: concurso web de preguntas gamberro («¿Te Vas a Forrar?», nombre provisional)

Fecha: 2026-11-30

## 1. Qué es y por qué

Un juego web de preguntas y respuestas con el formato clásico de concurso de televisión: 15 preguntas de dificultad creciente en una escalera de premios, 4 respuestas posibles, comodines, puntos seguros y opción de plantarse.

Lo que lo hace especial:
- **Está basado en el autor y su grupo de amigos.** Los personajes (presentador y amigos de la llamada) son gente real del grupo, con su forma de hablar, sus temas fuertes y sus temas flojos.
- **Tono gamberro andaluz.** El presentador se mete con el concursante con expresiones andaluzas y cachondeo constante.
- **Pensado para el pique.** Al terminar se comparte el resultado con los amigos y se les reta a jugar las mismas preguntas.

**Por qué:** para jugarlo y picarse con los amigos y que cualquiera (sobre todo gente joven de España) pueda jugarlo desde un enlace.

**Cómo se ve el éxito:** alguien recibe un enlace por WhatsApp, lo abre en el móvil, juega una partida en unos minutos, se ríe con el presentador y reenvía el reto a otro amigo.

## 2. Objetivos, no objetivos y antiobjetivos

**Objetivos**
- Partida completa para un jugador, jugable en móvil y ordenador sin registrarse ni instalar nada.
- Unas 750 preguntas en castellano para público joven de España, variadas en temas.
- Tres comodines simulados de forma creíble (50:50, llamada a un amigo y público).
- Personajes y frases fáciles de añadir o cambiar sin tocar el código.
- Compartir el resultado y retar a un amigo a jugar las mismas 15 preguntas.

**No objetivos**
- Ranking público o clasificaciones globales.
- Cuentas de usuario, servidor o base de datos.
- Multijugador en tiempo real o modo presentador para proyectar.
- Varios idiomas.

**Antiobjetivos** (cosas que lo harían un fracaso aunque funcione)
- Que parezca una copia del programa de televisión real: ni su nombre, ni su logotipo, ni su música, ni su estética. El formato de concurso sí se puede usar; su identidad, no.
- Que las pullas pasen a insultos de verdad o toquen temas delicados. El presentador se ríe de lo que haces en el juego, no de quién eres.
- Respuestas de broma: **las cuatro opciones de cada pregunta son siempre serias y creíbles.** El humor está en el presentador, los amigos y algunas preguntas curiosas.
- Preguntas con datos que caducan («¿quién es el número uno esta semana?»).
- Que los personajes se parezcan a un presentador o famoso real.
- Que sea pesado de cargar en un móvil normal con datos.

## 3. Restricciones

- Web estática: HTML, CSS y JavaScript sin frameworks ni compilación. Se tiene que poder abrir con un servidor de archivos estático cualquiera.
- Publicación gratuita en GitHub Pages o Netlify.
- Sin datos personales de los jugadores fuera de su propio navegador. Lo único guardado es local (`localStorage`): apodo del jugador, mejor resultado, preguntas vistas recientemente y si el sonido está silenciado.
- Contenido apto para público joven.
- El autor mantendrá preguntas, frases y personajes: los archivos de datos deben ser legibles y editables a mano.

## 4. Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **1. HTML/CSS/JS sin frameworks (elegido)** | Ligero, carga al instante desde WhatsApp, gratis de publicar, datos editables a mano, sin compilar | Algo menos estructurado si creciera mucho |
| 2. React con Vite | Más ordenado a gran escala | Instalar Node, compilar, más difícil de mantener para el autor, sin ventaja visible al jugar |
| 3. Motor de juegos (Godot) exportado a web | Animaciones muy elaboradas | Carga lenta en móvil, mal manejo de texto, editar preguntas incómodo |

**Elegido por el autor: el 1**, porque es lo más ligero para jugar desde un enlace y lo más fácil para mantener las preguntas y los personajes.

## 5. Lo que decidió el autor

### 5.1 Aspecto: estilo cómic pop
Elegido entre tres maquetas (plató neón, cómic pop y recreativa retro). La referencia es la maqueta B de `.superpowers/brainstorm/*/content/estilo-visual.html`:
- Fondo amarillo con trama de puntos tipo cómic.
- Bordes negros gruesos y sombras duras desplazadas (sin difuminar).
- Colores planos y chillones: amarillo, rojo, azul y blanco.
- Tipografía gruesa de cómic para los títulos y otra legible para preguntas y respuestas.
- Bocadillos de cómic para todo lo que dicen los personajes.
- Logotipo del nombre del juego inclinado, tipo sello.

### 5.2 Tono
- Gamberro, de cachondeo y con expresiones andaluzas.
- El presentador y los amigos hablan en andaluz coloquial («quillo», «ozú», «miarma», «pisha», «tener bulla», «columpiarse», «qué arte», «malaje»…). Las preguntas y respuestas, en castellano neutro.
- Respuestas siempre limpias y serias. Algunas preguntas pueden ser graciosas o curiosas.

### 5.3 Personajes
- **Presentador**: siempre visible, con varias expresiones (neutral, burlón, sorprendido, contento y «no me lo puedo creer») y un bocadillo de texto.
- **Amigos de la llamada**: varios personajes basados en los amigos del autor. **Cada uno domina unos temas, se defiende en otros y no tiene ni idea de otros.** Al usar la llamada, el jugador **elige a quién llama**, y lo que sabe el amigo sobre el tema de la pregunta decide si acierta y con qué seguridad responde. Cada amigo tiene tres formas de contestar: seguro, dudando y sin idea.
- **Público**: viñeta con caras y gráfico de barras. Si es genérico o gente del grupo está pendiente de la ficha.
- **Imágenes**: las pondrá el autor como PNG con fondo transparente en `personajes/`. Mientras no existan, el juego usa personajes provisionales dibujados con código (SVG o CSS) que se puedan sustituir sin tocar la lógica.
- Los datos de los personajes vienen de `fichas-personajes.md`, que el autor está rellenando. **El juego debe funcionar con cualquier número de amigos (mínimo 1).**
- *(Decisiones de Claude)* La ficha es solo para recoger los datos: el juego no la lee. Claude pasa su contenido a un archivo de datos propio de personajes (temas, frases, nivel de cada tema e imagen). Mientras la ficha esté vacía, se desarrolla con un **reparto provisional de 3 o 4 amigos inventados**, con nombres y frases inventados por Claude, que luego se sustituyen.
- *(Decisión de Claude)* **Consentimiento:** en la versión publicada solo salen los amigos marcados con «Sí». Los que estén en «No» o «Pendiente» se quedan fuera, y si no queda ninguno se usa el reparto inventado. Cada personaje tiene un campo en los datos para activarlo o desactivarlo.

### 5.4 Compartir y pique
- Al terminar (al fallar, al plantarse o al ganar) se genera una **tarjeta con estilo de cómic** con el resultado: pregunta alcanzada, premio y una frase del presentador. Se comparte con el botón de compartir del móvil (Web Share API), con descarga de la imagen o copia del texto como alternativa.
- **Reto con las mismas preguntas**: el enlace que se comparte lleva las 15 preguntas exactas de la partida, el apodo de quien reta y hasta dónde llegó. Quien lo abre juega esas mismas 15 preguntas y al final ve la comparación («Has llegado más lejos que Juanma, ¡toma!»).
- Sin ranking público.

## 6. Propuestas de Claude

Todo lo de esta sección lo propuso Claude. El autor no lo ha discutido punto por punto: queda aceptado al aprobar este documento. Las reglas de la sección 6.1 (escalera, puntos seguros y tiempos) van en un archivo de configuración, no fijadas en la lógica, para poder cambiarlas sin reescribir código.

### 6.1 Reglas de la partida
- 15 preguntas. Puntos seguros en la 5.ª y la 10.ª: si fallas, te llevas el último punto seguro superado.
- Puedes plantarte en cualquier momento antes de responder y te llevas el premio de la última pregunta acertada.
- Escalera de premios en euros, de 100 € a 1.000.000 €: 100 · 200 · 300 · 500 · **1.000** · 2.000 · 4.000 · 8.000 · 16.000 · **32.000** · 64.000 · 125.000 · 250.000 · 500.000 · 1.000.000.
- Cada comodín se usa una vez por partida.
- **Sin límite de tiempo.** Si el jugador tarda, el presentador suelta frases de «estás tardando» cada cierto tiempo (la primera hacia los 15 segundos). Es solo humor, no penaliza.
- Se pide un apodo al jugador la primera vez (para la tarjeta y los retos) y se recuerda en el navegador.

### 6.2 Comodines
- **50:50**: quita dos respuestas incorrectas al azar.
- **Llamada**: muestra la lista de amigos con su cara y sus temas fuertes. El jugador elige a uno. La probabilidad de que acierte depende de lo que domina ese tema (domina > se defiende > ni idea) y baja con el nivel de la pregunta. El tono de la respuesta (seguro, dudando o sin idea) va en coherencia. Con «ni idea» puede decir que no lo sabe sin dar letra.
- **Público**: gráfico de barras con porcentajes. La respuesta correcta recibe la mayoría en las preguntas fáciles y el reparto es más disperso en las difíciles, donde a veces gana una incorrecta.
- Si se usó el 50:50 antes, la llamada y el público solo reparten entre las dos respuestas que quedan.

### 6.3 Preguntas
- Unas **750**: 50 por nivel en 15 niveles. **Las redacta y comprueba Claude, y entran en este plan** (decisión de Claude). Se hacen por fases: primero un lote inicial de unas 10 por nivel (150) para construir y probar el juego, y después se completan hasta 50 por nivel en tandas por temas. Cada tanda se revisa: una sola respuesta correcta indiscutible, nivel coherente y nada que caduque.
- Temas: Historia, Geografía, Ciencia y naturaleza, Matemáticas, Lengua y literatura, Arte, Música, Cine y series, Videojuegos, Fútbol, Otros deportes, Internet y redes, Comida, Tele y famosos, Cultura general «de bar». El autor puede añadir temas en la ficha, y los temas de los amigos deben coincidir con estos.
- Los temas se reparten por todos los niveles. La dificultad viene de la pregunta, no del tema.
- La partida no repite tema en preguntas seguidas si puede evitarlo y evita las preguntas vistas en las últimas partidas de ese navegador.
- Cada pregunta tiene un identificador fijo que no cambia nunca, para que los enlaces de reto sigan funcionando aunque se añadan preguntas.
- Opcional: una **curiosidad** breve que se muestra tras fallar o acertar.
- Cada pregunta debe tener una única respuesta correcta indiscutible y estar comprobada.

### 6.4 Frases
- Banco de frases del presentador por momento: inicio de partida, inicio de pregunta (según dificultad), tardar, cada comodín, acierto, fallo, plantarse, última pregunta y victoria. Con suficientes variantes para no repetirse en una partida (mínimo 5 o 6 por momento, más en acierto y tardar).
- Frases propuestas en la conversación como punto de partida. El autor las revisará y corregirá el andaluz. «¡ME CAGO EN LA…!» de la victoria está marcada como dudosa: el autor decide.
- Las frases de cada amigo salen de su ficha. Si faltan, se usan frases genéricas.

### 6.5 Sonido y animaciones
- Efectos cortos de cómic (acierto, fallo, comodín, clic) y una música de tensión de broma. Deben ser originales o generados con código (Web Audio), nunca la música del programa real.
- Botón de silencio siempre visible, recordado en el navegador.
- Onomatopeyas a pantalla completa al acertar o fallar («¡ZAS!», «¡BOING!», «¡OLÉ!») y temblor de pantalla al fallar. Hay que respetar `prefers-reduced-motion`.

### 6.6 Pantallas
1. **Inicio**: logo, presentador saludando, botón de jugar, apodo y mejor resultado. Si se entra con un enlace de reto: «Juanma te reta: llegó a la 9 (32.000 €). ¿Le ganas?».
2. **Pregunta**: escalera de premios (en el móvil se despliega con un botón), comodines, silencio, presentador con bocadillo, pregunta y 4 respuestas. Al elegir: respuesta marcada, un momento de suspense y la revelación.
3. **Viñetas de comodín**: llamada (elegir amigo y ver su respuesta) y público (gráfico).
4. **Final**: resultado, frase del presentador, comparación con el reto si lo hay, tarjeta para compartir, botones de «Retar a un amigo» y «Jugar otra».

## 7. Lo que queda a criterio de quien lo construya
- Estructura de carpetas y archivos de código.
- Formato exacto de los archivos de datos (JSON o JS), siempre que sean legibles y editables a mano por el autor.
- Cómo codificar las preguntas del reto en el enlace (por ejemplo, la lista de identificadores) sin que quede demasiado largo para WhatsApp.
- Tipografías concretas (libres para uso web), paleta exacta y animaciones dentro del estilo cómic pop.
- Diseño de los personajes provisionales.
- Generación de la imagen de la tarjeta (por ejemplo, con Canvas).
- Cómo se ponderan exactamente las probabilidades de los comodines, cumpliendo lo de la sección 6.2.
- Accesibilidad básica: contraste suficiente, navegación con teclado, botones grandes en el móvil.

## 8. Pendiente del autor (no bloquea empezar)
- Rellenar `fichas-personajes.md`: presentador, amigos (temas, frases, aspecto, consentimiento) y público.
- Generar las imágenes de los personajes con el prompt de la conversación (incluido en el anexo).
- Revisar y corregir las frases andaluzas.
- Nombre definitivo del juego.

## Anexo: prompt para generar personajes

Generar una hoja de expresiones por personaje en una sola imagen, con fondo blanco liso, y quitar el fondo después.

> Character expression sheet, comic pop art style, bold thick black outlines, flat vibrant colors, halftone dot shading, retro 60s comic book look. Same character shown 5 times in a grid, upper body only, facing slightly toward the viewer, consistent face, hair and clothes in every pose. Plain white background, no text, no speech bubbles. Character: [DESCRIPCIÓN]. Expressions: 1) neutral friendly smile, 2) mocking smirk with one eyebrow raised, 3) shocked with mouth wide open, 4) laughing out loud, 5) facepalm in disbelief.

Para los amigos, las expresiones son: 1) confident thumbs up, 2) doubtful scratching head, 3) clueless shrugging.
