# Capa audiovisual v0.1: «El mundo es tu tablero»

Orden `20261216-008-claude-code` (issue #80 del centro de control). Es una renovación visual y sonora del juego **actual**, jugable en `index.html`. No es un boceto aparte.

## Qué cambia y qué no

| Se conserva sin cambios | Cambia (solo presentación) |
|---|---|
| Motor, reglas, fases, IA, estadísticas, catálogo de 200 cartas, mazos, guardado, campaña, pase, tienda, despliegue | Tablero, terrenos, piezas, cartas de la mano, panel de carta, efectos, música, fin de partida y sobres |

- `index.html` solo recibe **5 líneas de carga**: 1 `<link>`, 1 comentario y 3 `<script>`. Una prueba automática compara el archivo con `main` y confirma que el resto es idéntico.
- `sw.js` agrega los 4 archivos a la caché sin conexión y sube a `dal-shell-v2`.
- La capa llama siempre primero a la función original y devuelve su mismo resultado. Si falla, registra el error en `DAL_AV.errores` y el juego sigue funcionando.
- Para desactivarla: `index.html?av=0` (o `localStorage.dal_av_off = '1'`).

## Archivos

| Archivo | Contenido |
|---|---|
| `arte.js` | Arte original en SVG procedural, generado desde los datos de cada carta: el tipo define la silueta (dragón, bestia, guerrero, hechicero, no-muerto, demonio, alado, roca, acuático y máquina), el fondo define la paleta, el hábitat define la escena y la rareza define el aura y la corona. Las magias y trampas usan sellos rúnicos. Hay además 2 líderes. Es determinista y usa caché |
| `musica.js` | Secuenciador Web Audio con batería sintetizada, bajo, arpegio y colchón armónico. Tiene una pista de menú (84 BPM) y una de duelo de tensión (118 BPM, La menor – Fa – Re menor – Mi) con intensidad 0–2 según los LP y el turno. Incluye remates de victoria (redoble y fanfarria), derrota y apertura de sobre |
| `capa-audiovisual.js` | Integración: envuelve `renderBoard`, `renderPiece`, `renderHand`, `showCip`, `combat`/`aiCombat`, `destroyPiece`, `spawnDmgFx`, `endGame`, `sfx`, la música y `showPackOpenAnimation` |
| `capa-audiovisual.css` | Dirección «Relicario Arcano», el concepto 1 recomendado por Antigravity (orden 006, PR #79 del centro de control) |
| `test/capa.test.js` | 6 pruebas: el catálogo se lee completo, las 200 ilustraciones son válidas y sin recursos externos, todos los tipos están cubiertos, el texto se escapa, el secuenciador funciona e `index.html` es idéntico a `main` |

## Funciones visibles

- **Tablero:**
  - Es cuadrado y se ajusta al espacio disponible, en móvil y en escritorio.
  - Los 8 terrenos tienen textura propia y relieve: pradera con hierba, bosque con copas, montaña con picos nevados, océano con olas y brillo, oscuridad con luna y niebla, volcán con grietas de lava que laten, tierra con sillares y hielo con facetas hexagonales y destellos.
  - Cada casilla lleva un **sello de código** (PR, BS, MT, OC, OS, VL, TR, HL) que sigue visible aunque haya una pieza encima. Así el terreno se distingue sin depender solo del color, como propuso Antigravity.
- **Monstruos en el tablero:**
  - Cada uno tiene una figura coherente con su carta y se balancea en reposo.
  - En ataque está de pie. En defensa aparece agachado, con un escudo-cúpula dorado y la etiqueta DEF **sin girar 90°**.
  - Un ★ verde marca la afinidad de hábitat. El aura indica la rareza.
  - Las cartas boca abajo propias se ven translúcidas y con la etiqueta «OCULTO». Las del rival muestran un dorso ornamentado y no revelan nada.
- **Animaciones:**
  - Invocación: portal de luz y partículas.
  - Movimiento: deslizamiento de casilla a casilla.
  - Ataque: estela, tajo e impacto, con sacudida del tablero.
  - Destrucción: fragmentos y una sacudida fuerte.
  - Magia, curación y trampa: círculo rúnico.
  - Daño al líder: viñeta roja.
- **Cartas de la mano y panel:** ilustración completa con escena e insignia de afinidad. Se conservan el nombre, las estrellas, el nivel, el ATK/DEF y la rareza originales.
- **Sonido:**
  - Música moderna y dinámica, que se intensifica cuando los LP bajan de 2600 o de 1200, o desde el turno 8.
  - Los efectos originales se mantienen, con una capa grave añadida en la invocación, la destrucción y la magia.
  - El botón de silencio sigue funcionando.
- **Victoria:** rayos giratorios, título animado, confeti, fanfarria y el eslogan. La derrota tiene un tratamiento sobrio.
- **Sobres y premios:** sobre ilustrado que flota y brilla, se rasga y destella al abrirlo, y deja ver las cartas volteándose en 3D con un brillo según la rareza. Las cartas obtenidas son las mismas que entrega el juego.
- **Accesibilidad:** con `prefers-reduced-motion` las animaciones se reducen al mínimo.

## Verificación (Chromium headless, en esta sesión)

| Prueba | Resultado |
|---|---|
| `node --test av/test/*.test.js` | 6/6 |
| Partida automatizada de 6 rondas en escritorio (1280×860) y móvil (Pixel 7), con invocaciones, IA, victoria y sobre | 0 errores de consola, 0 errores de la capa, sin desplazamiento horizontal |
| Mismo recorrido con `?av=0` | 0 errores: el juego original queda intacto |
| Rendimiento en móvil emulado con la CPU 4 veces más lenta | 52–56 fps con la capa, frente a 59–61 sin ella. Cada redibujado del tablero y la mano tarda 47–98 ms, frente a ≈2 ms; solo ocurre al actuar |

Las capturas están en `docs/capturas/`.

## Herramientas y límites

- **Usadas:** Claude Code (código, SVG, Web Audio y CSS), Node 22 y Playwright/Chromium para las pruebas.
- **No hubo** gastos, APIs de pago, compras de créditos, publicación ni fusión.
- **Gemini, Nano Banana, Stitch, Flow, Veo y Lyria:** no son accesibles desde esta sesión. No hay conector ni cuenta enlazada, y no se usaron. Para usarlos hace falta que Mauricio conecte oficialmente la cuenta de Google AI que ya tiene contratada, o que los use Antigravity, que informó tener un generador de imágenes integrado.
- **Las 3 ilustraciones de Antigravity** (PR #79) **no se incorporaron**, porque esta sesión no puede verificar su licencia de uso comercial. Si se confirma la licencia, se pueden mapear a cartas concretas sin tocar el código, sustituyendo `cardArt` para esos `id`.
- **Pendiente:**
  - Ilustrar también el álbum, el constructor de mazos y la tienda, que siguen mostrando emoji.
  - Reducir el coste de redibujado reutilizando las casillas en lugar de reconstruir el DOM, lo que obliga a tocar `renderBoard`.
  - Aplicar la vista previa de combate y el modo daltónico del concepto 3.

## Posibles errores del juego observados (solo se informan, no se corrigieron)

- La mano puede llegar a 7 cartas aunque la etiqueta indique «/5», por ejemplo «TU MANO (7/5)» tras varios turnos.
- En la tabla `HABITAT` falta `ice`, y ningún monstruo tiene hábitat de hielo. Esto ya se había informado en la orden 005.
