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

## v0.2 — Muestra realista (2026-12-18, rama `claude/audiovisual-realista-local`)

Primera muestra con ilustraciones realistas de fantasía, generadas con Gemini (Nano Banana) desde la cuenta Google AI Pro de Mauricio, sin gastos adicionales. **Las reglas, las estadísticas y el catálogo no cambian.** La imagen reemplaza solo la ilustración, y el nombre, el ATK/DEF, el nivel, la rareza y el efecto siguen saliendo del motor.

| Recurso | Archivos | Formato |
|---|---|---|
| 6 cartas: Dragón Ancestral (1), Fénix Eterno (2), Rey Lich (3), Golem Titán (4), Bestia Salvaje (8) y Kraken Primordial (63) | `av/img/cartas/*.webp` | 600×800, entre 67 y 94 KB |
| 8 terrenos: pradera, bosque, montaña, océano, oscuridad, volcán, tierra y hielo | `av/img/terrenos/*.webp` | 384×384, entre 19 y 52 KB |

- **Cartas:** `arte.js` usa la ilustración realista si la carta está en `REAL`. Las otras 194 conservan el SVG procedural.
- **Tablero:** cada monstruo se muestra como una ficha-retrato con marco según su rareza y una franja azul o roja según el bando. La cúpula de defensa, la estrella de afinidad y las etiquetas ATK/DEF siguen igual.
- **Terrenos:** son texturas pintadas con viñeta, y se mantienen el sello de código y las animaciones de océano, volcán y hielo. El marco del tablero es de piedra con filo dorado.
- **Errores de v0.1 corregidos:**
  - La animación de ataque nunca se ejecutaba: `combatFx` recibía los argumentos por separado y lanzaba «args is not iterable».
  - El panel de carta quedaba vacío al tocar una carta de la mano: faltaba envolver `showCipCard`.
  - El tablero se cortaba al abrir el panel: ahora un `ResizeObserver` lo reajusta.
- **Licencias:** Google no reclama la propiedad de los resultados de Gemini, y las imágenes llevan SynthID, una marca de agua invisible. Para Flow, Stitch y Lyria el uso comercial todavía no está verificado.
- **Verificación:**
  - 7 de 7 pruebas pasan.
  - En Chromium a 472×620, 1280×800 y 375×812 (móvil): el tablero entra completo, sin desplazamiento horizontal y con 0 errores de la capa.
  - Partida automática hasta la victoria de la IA: 0 errores y animaciones de ataque visibles.
  - Con `?av=0` el juego original queda intacto.

## v0.3 (2026-12-18) — trabajo coordinado Claude Code + Antigravity
- **+10 ilustraciones realistas** (Gemini / Nano Banana, plan Google AI Pro, sin costo extra): mazo Imperio Dragón — ids 9, 12, 15, 67, 69, 78, 80, 96, 157, 166 (`av/img/cartas/c<id>.webp`, 600×800). Total: 16 cartas realistas.
- **Efectos sonoros nuevos** `av/sfx.js` — creado por **Antigravity** (PR #8): ataque, defensa, invocación, destrucción, magia, trampa, curación, daño al líder, sobre, victoria y derrota, sintetizados con Web Audio. La capa los usa para combate y sobres; clics de menú siguen con el sonido original. Si `av/sfx.js` falta o falla, vuelve al sonido original.
- **Sonidos por reino y por trampa** (orden 936): `sfx(tipo, { reino })` y `sfx('trap', { trampa })`. Se escuchan en `av/test/muestrario.html` (doble clic) y se miden con `node av/test/medir-sonidos.js`.
- **Correcciones de la revisión independiente de Antigravity** (comentario en PR #7): resaltados de selección/movimiento/ataque visibles de nuevo; anillo dorado de sobres por encima del overlay; IDs SVG únicos por casilla; color épico coherente (naranja); sin `:has()`; nombre de carta escapado en sobres; observador de sobres que siempre se desconecta; `showCip` nunca revela cartas ocultas del rival; `#avFx` con `aria-hidden`.
- Reglas, estadísticas y mecánicas sin cambios (`index.html` solo suma la línea de carga de `av/sfx.js`; la prueba lo verifica contra `main`).

## v0.5 (2026-12-19) — orden 20261219-renovacion-integral-claude-code

- **12 ilustraciones realistas nuevas** (Gemini / Nano Banana): cartas insignia de los mazos que no tenían arte (IDs 5, 7, 61, 64, 65, 71, 72, 74, 79, 82, 167, 169). Total: **28 de 200**. Inventario por ID y procedencia en [`INVENTARIO-ARTE.md`](INVENTARIO-ARTE.md) (`node scripts/inventario_arte.js`).
- **Vitrina de cartas** (`AV.carta`): álbum, constructor de mazo y detalle muestran cartas de tamaño razonable con ilustración, nombre, nivel, ATK/DEF, rareza, afinidad y efecto. Las cartas sin arte definitivo se marcan «Boceto»; no se declara arte que no existe.
- **Catálogo de prueba**: botón «Ver catálogo (prueba)» en el álbum o `?catalogo=1`. Muestra las 200 cartas sin modificar la colección ni el guardado, sin monetización.
- **Selección de mazos ilustrada**: retrato de la carta insignia, monstruos/magias/trampas, ATK promedio y máximo, y cuántas cartas tienen ilustración realista.
- Capturas reales PC y móvil en `docs/capturas/v0.5/`.
- Sin cambios en `index.html`, motor, reglas, estadísticas ni catálogo.
