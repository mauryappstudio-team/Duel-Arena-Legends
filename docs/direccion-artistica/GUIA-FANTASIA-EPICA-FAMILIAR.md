# Guía de dirección artística — fantasía épica familiar

Duel Arena Legends · vigente desde 2026-12-20 (orden `20261220-direccion-artistica-familiar-claude-code`).
Estado: **propuesta para aprobación de Mauricio**. Hasta que la apruebe, no se inicia producción masiva de arte nuevo.

> Esta guía es un criterio interno de estilo. **No es una clasificación etaria oficial** (ESRB, PEGI, IARC u otra) ni promete una. Cualquier clasificación la otorga el organismo correspondiente al publicar.

## 1. Idea central

Un mundo de fantasía épica **luminoso, heroico y asombroso**, que disfruten juntos niños y adultos. Las criaturas imponen por su **majestad**, no por el miedo. El conflicto es un duelo de poder y estrategia, no de crueldad.

Palabras guía: *majestuoso · heroico · vivo · legible · elemental · asombro*.
Palabras a evitar: *macabro · demoníaco · grotesco · sangriento · infernal · aterrador*.

## 2. Estilo de ilustración

| Aspecto | Sí | No |
|---|---|---|
| Técnica | Ilustración premium semirrealista, pintura digital con pincelada visible y acabado limpio | Fotorrealismo crudo, 3D plástico, caricatura infantil plana |
| Color | Paleta viva y saturada; cada elemento con su color dominante (ver §4); acentos de luz cálida | Escenas casi monocromas en negro/rojo; marrones apagados como color principal |
| Iluminación | Luz principal clara, contraluz o luz de contorno que separe la figura del fondo; rostro y silueta siempre legibles | Figuras negras sobre fondo negro; siluetas que se pierden en humo o niebla |
| Composición | Figura completa o de tres cuartos, centrada, con aire alrededor; fondo sencillo que no compita | Fondos recargados; el personaje cortado por el marco de la carta |
| Expresión | Decidida, serena, orgullosa, juguetona según el personaje | Sonrisas siniestras, bocas abiertas con colmillos en primer plano, ojos vacíos |
| Legibilidad | Se reconoce la carta en la miniatura de 192×256 | Detalles que solo se entienden a tamaño completo |

## 3. Contenido

**Permitido:** dragones, fénix, gólems, titanes, elementales, hechiceros, guerreros, bestias, criaturas marinas, espíritus de luz o de tormenta, magia elemental espectacular, armaduras ornamentadas, ruinas antiguas bonitas, cielos dramáticos pero coloridos.

**Evitar siempre:**
- Terror: atmósferas de película de miedo, cementerios, criptas, figuras acechando en la oscuridad.
- Estética demoníaca extrema: cuernos de cabra, alas de murciélago con rostro diabólico, pentagramas, sonrisas malignas.
- Gore y violencia gráfica: sangre, heridas, cadáveres, huesos, armas ensangrentadas.
- Grotesco: deformaciones corporales, carne expuesta, insectos repulsivos en primer plano.
- Símbolos macabros: calaveras decorativas, ataúdes, cadenas de tortura, altares de sacrificio.
- Símbolos religiosos reales usados como enemigos.
- Elementos reconocibles de otros juegos o franquicias (personajes, diseños de cartas, logotipos, criaturas registradas): **la identidad visual es original**.

**Cómo tratar personajes «oscuros» del catálogo sin cambiar reglas ni nombres:** se reinterpretan como **fuerzas elementales nobles** (sombra = noche estrellada y violeta, no muerte; fuego = volcán y fénix, no infierno; no-muertos = espíritus de luz o niebla, no cadáveres). Ejemplos en la §6.

## 4. Paleta por elemento / terreno

| Elemento | Colores dominantes | Luz |
|---|---|---|
| Fuego / volcán | naranja, dorado, rojo cálido, toques violeta en el cielo | atardecer dorado |
| Agua / océano | turquesa, azul profundo, espuma blanca | sol entre nubes, reflejos |
| Hielo | celeste, blanco, plata, toques lavanda | luz fría brillante |
| Tierra / montaña | ocre, verde musgo, gris piedra, oro en runas | luz de mediodía |
| Bosque / pradera | verdes vivos, flores amarillas, luz entre hojas | rayos de sol |
| Viento / tormenta | blanco, gris perla, azul eléctrico | relámpagos luminosos |
| Sombra / oscuridad | violeta, índigo, azul noche, **estrellas y nebulosas** | luna y brillo estelar, nunca negro puro |
| Luz / sagrado | dorado, blanco, celeste | resplandor solar |

## 5. Interfaz, terrenos y sonido

- **Interfaz:** mantener contraste AA en textos; el fondo del tablero no debe bajar de un brillo medio; los marcos de rareza conservan sus colores actuales. Evitar viñeteado negro intenso en las pantallas de menú.
- **Terrenos:** los 8 actuales (`av/img/terrenos/`) son adecuados. El terreno **Oscuridad** (`dark.webp`) es el más apagado: se recomienda aclararlo con un tinte violeta-estrellado (CSS o nueva textura) para que las cartas sobre él se lean igual que en los demás.
- **Sonido:** los efectos de `av/sfx.js` son de juego de cartas (golpes, arpegios, campanas), sin gritos ni sonidos de terror. Dos ajustes sugeridos: suavizar el «tritono oscuro» de la Trampa (efecto 6) y la «disonancia dramática» del Daño al líder (efecto 8) para que suenen a tensión de juego y no a susto. La música de Flow Music es épica orquestal; mantenerla.

## 6. Plantilla de instrucción para generar arte (Gemini / Nano Banana)

```
Genera una imagen vertical en proporción 3:4 para una carta de un juego de cartas original de
fantasía épica familiar. Estilo: ilustración premium semirrealista pintada a mano digital, colores
vivos y saturados, iluminación clara y legible con luz cálida de contorno, composición centrada con
el personaje completo y un fondo sencillo que no compita. Tono heroico y majestuoso, apto para niños
y adultos: sin terror, sin gore, sin sangre, sin calaveras, sin cuernos demoníacos, sin símbolos
macabros, expresión decidida pero no aterradora. Sin texto, sin marco, sin logotipos.
Personaje: «<nombre de la carta>», <descripción según §3 y paleta según §4>.
```

Reinterpretaciones usadas en la muestra comparativa (`MUESTRA-COMPARATIVA.md`):

| Carta | Antes | Ahora |
|---|---|---|
| Demonio Llameante | demonio con cuernos y cadenas en lava | guardián elemental de fuego con alas de ave |
| Rey Lich | rey esqueleto con calaveras en un cementerio | rey hechicero de las nieblas esmeralda en ruinas de mármol |
| Espectro del Caos | demonio violeta en una catedral con altar | espíritu de tormenta violeta sobre cristales |
| Señor del Vacío | caballero demoníaco con cuernos | caballero cósmico guardián de las estrellas |

## 7. Reglas de producción

- Máximo **12 imágenes al día** en total (muestras + reemplazos), con la cuota incluida en Google AI Pro. Sin compras de créditos.
- No se borran originales: las versiones anteriores se conservan en `recursos-originales/` (fuera de git) y en el historial de git.
- Cada imagen nueva se registra en `av/INVENTARIO-ARTE.md` con su procedencia (Gemini / Nano Banana, fecha). Origen IA declarado; las imágenes llevan SynthID.
- **No cambian** reglas, estadísticas, nombres del catálogo, rarezas ni el tablero. Si un nombre del catálogo choca con la guía (ver lista en `CLASIFICACION-28.md` §3), la decisión de renombrarlo es de Mauricio.
